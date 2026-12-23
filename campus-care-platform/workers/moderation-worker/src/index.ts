import { createClient } from 'redis';
import { Pool } from 'pg';
import {
  ModerationJobPayloadSchema,
  type ModerationJobPayload,
} from '@campuscare/shared-contracts';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://localhost:6379';
const DATABASE_URL =
  process.env.DATABASE_URL ??
  'postgres://campuscare:campuscare_dev@localhost:5432/campuscare';

const QUEUE_KEY = 'campuscare:moderation:queue';
const DLQ_KEY = 'campuscare:moderation:dlq';
const MAX_RETRIES = 3;

const pool = new Pool({ connectionString: DATABASE_URL });
const redis = createClient({ url: REDIS_URL });

let running = true;

/**
 * Safety classifier stub.
 * Privacy rule: NEVER log raw post bodies or matched distress keywords.
 */
async function processJob(job: ModerationJobPayload): Promise<void> {
  if (job.targetType === 'story') {
    const res = await pool.query<{ id: string }>(
      `SELECT id FROM stories WHERE id = $1`,
      [job.targetId],
    );
    if (res.rowCount === 0) {
      throw new Error('Target story not found');
    }
    // Plug in async safety classifier here; stories remain 'pending' for human-in-the-loop review
  } else if (job.targetType === 'room_message') {
    const res = await pool.query<{ id: string }>(
      `SELECT id FROM room_messages WHERE id = $1`,
      [job.targetId],
    );
    if (res.rowCount === 0) {
      throw new Error('Target room_message not found');
    }
  }

  console.info(
    JSON.stringify({
      event: 'moderation_job_processed',
      jobId: job.jobId,
      targetType: job.targetType,
      attempt: job.attempt,
    }),
  );
}

async function handleFailure(
  rawPayload: string,
  job: ModerationJobPayload | null,
): Promise<void> {
  if (job && job.attempt < MAX_RETRIES) {
    const nextJob: ModerationJobPayload = {
      ...job,
      attempt: job.attempt + 1,
    };
    await redis.lPush(QUEUE_KEY, JSON.stringify(nextJob));
    console.warn(
      JSON.stringify({
        event: 'moderation_job_retried',
        jobId: job.jobId,
        attempt: nextJob.attempt,
      }),
    );
    return;
  }

  await redis.lPush(DLQ_KEY, rawPayload);
  console.error(
    JSON.stringify({
      event: 'moderation_job_dlq',
      jobId: job?.jobId ?? 'unparseable',
    }),
  );
}

async function run(): Promise<void> {
  await redis.connect();
  console.info(JSON.stringify({ event: 'moderation_worker_started' }));

  while (running) {
    const item = await redis.brPop(QUEUE_KEY, 2);
    if (!item) continue;

    let parsedJob: ModerationJobPayload | null = null;
    try {
      const json = JSON.parse(item.element);
      parsedJob = ModerationJobPayloadSchema.parse(json);
      await processJob(parsedJob);
    } catch {
      await handleFailure(item.element, parsedJob);
    }
  }
}

async function shutdown(signal: string): Promise<void> {
  running = false;
  console.info(JSON.stringify({ event: 'moderation_worker_stopping', signal }));
  await Promise.allSettled([redis.quit(), pool.end()]);
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

run().catch((err) => {
  console.error(
    JSON.stringify({
      event: 'moderation_worker_fatal',
      name: err instanceof Error ? err.name : 'UnknownError',
    }),
  );
  process.exit(1);
});
