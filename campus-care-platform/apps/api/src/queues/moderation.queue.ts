import { randomUUID } from 'node:crypto';
import { createClient } from 'redis';
import type {
  ModerationJobPayload,
  ModerationTargetType,
} from '@campuscare/shared-contracts';
import { env } from '../config/env.js';

export const MODERATION_QUEUE_KEY = 'campuscare:moderation:queue';

let redisClient: ReturnType<typeof createClient> | null = null;

async function getRedisClient() {
  if (!redisClient) {
    redisClient = createClient({ url: env.REDIS_URL });
    redisClient.on('error', () => {
      // Avoid logging connection strings or user content
    });
  }
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
  return redisClient;
}

export async function enqueueModerationJob(
  targetType: ModerationTargetType,
  targetId: string,
): Promise<void> {
  const payload: ModerationJobPayload = {
    jobId: randomUUID(),
    targetType,
    targetId,
    attempt: 0,
    enqueuedAt: new Date().toISOString(),
  };

  const client = await getRedisClient();
  await client.lPush(MODERATION_QUEUE_KEY, JSON.stringify(payload));
}

export async function closeQueueClient(): Promise<void> {
  if (redisClient?.isOpen) {
    await redisClient.quit();
  }
}
