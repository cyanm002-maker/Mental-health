import { env } from './config/env.js';
import { createApp } from './app.js';
import { closeDatabasePool } from './db/pool.js';
import { closeQueueClient } from './queues/moderation.queue.js';

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.info(
    JSON.stringify({
      event: 'server_started',
      port: env.PORT,
      env: env.NODE_ENV,
    }),
  );
});

async function shutdown(signal: string): Promise<void> {
  console.info(JSON.stringify({ event: 'shutdown_initiated', signal }));
  server.close(async () => {
    await Promise.allSettled([closeDatabasePool(), closeQueueClient()]);
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
