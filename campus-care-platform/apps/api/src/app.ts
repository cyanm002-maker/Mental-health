import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env, SAFETY_CONSTANTS } from './config/env.js';
import { checkDatabaseHealth } from './db/pool.js';
import { errorHandler } from './middleware/error-handler.js';
import { requestIdMiddleware } from './middleware/request-id.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { crisisRouter } from './modules/crisis/crisis.routes.js';
import { directoryRouter } from './modules/directory/directory.routes.js';
import { moderationRouter } from './modules/moderation/moderation.routes.js';
import { roomsRouter } from './modules/rooms/rooms.routes.js';
import { sessionsRouter } from './modules/sessions/session.routes.js';
import { storiesRouter } from './modules/stories/stories.routes.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: env.WEB_ORIGIN,
      credentials: false,
    }),
  );
  app.use(express.json({ limit: SAFETY_CONSTANTS.JSON_BODY_LIMIT }));
  app.use(requestIdMiddleware);

  app.get('/healthz', async (_req, res) => {
    const dbOk = await checkDatabaseHealth();
    res.status(dbOk ? 200 : 503).json({
      status: dbOk ? 'ok' : 'degraded',
      service: 'campuscare-api',
      db: dbOk ? 'up' : 'down',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/sessions', sessionsRouter);
  app.use('/api/crisis', crisisRouter);
  app.use('/api/directory', directoryRouter);
  app.use('/api/rooms', roomsRouter);
  app.use('/api/stories', storiesRouter);
  app.use('/api/moderation', moderationRouter);

  app.use(errorHandler);

  return app;
}
