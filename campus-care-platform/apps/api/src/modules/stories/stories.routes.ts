import { Router } from 'express';
import { CreateStorySchema } from '@campuscare/shared-contracts';
import { pool } from '../../db/pool.js';
import { requireAnonToken } from '../../middleware/anon-token.js';
import { enqueueModerationJob } from '../../queues/moderation.queue.js';

export const storiesRouter = Router();

storiesRouter.get('/', async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, category, title, body, takeaway, status, created_at AS "createdAt"
       FROM stories
       WHERE status = 'approved'
       ORDER BY created_at DESC
       LIMIT 30`,
    );
    res.json({ stories: result.rows });
  } catch (err) {
    next(err);
  }
});

storiesRouter.post('/', requireAnonToken, async (req, res, next) => {
  try {
    const payload = CreateStorySchema.parse(req.body);
    const result = await pool.query<{
      id: string;
      category: string;
      title: string;
      body: string;
      takeaway: string | null;
      status: string;
      createdAt: string;
    }>(
      `INSERT INTO stories (session_id, category, title, body, takeaway, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING id, category, title, body, takeaway, status, created_at AS "createdAt"`,
      [
        req.anonSession!.sid,
        payload.category,
        payload.title,
        payload.body,
        payload.takeaway ?? null,
      ],
    );

    const story = result.rows[0]!;
    // Async moderation enqueue (non-blocking if Redis is unavailable during local dev)
    enqueueModerationJob('story', story.id).catch(() => {});

    res.status(201).json({ story });
  } catch (err) {
    next(err);
  }
});
