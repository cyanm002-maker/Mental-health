import { Router } from 'express';
import {
  CreateModerationReportSchema,
  ReviewModerationDecisionSchema,
} from '@campuscare/shared-contracts';
import { pool } from '../../db/pool.js';
import { requireAnonToken } from '../../middleware/anon-token.js';
import { requireModAuth } from '../../middleware/mod-auth.js';
import { enqueueModerationJob } from '../../queues/moderation.queue.js';

export const moderationRouter = Router();

moderationRouter.post('/reports', requireAnonToken, async (req, res, next) => {
  try {
    const payload = CreateModerationReportSchema.parse(req.body);
    const result = await pool.query<{
      id: string;
      targetType: string;
      targetId: string;
      reason: string;
      status: string;
      createdAt: string;
    }>(
      `INSERT INTO moderation_reports (target_type, target_id, reason, reporter_sid)
       VALUES ($1, $2, $3, $4)
       RETURNING id, target_type AS "targetType", target_id AS "targetId", reason, status, created_at AS "createdAt"`,
      [payload.targetType, payload.targetId, payload.reason, req.anonSession!.sid],
    );

    const report = result.rows[0]!;
    enqueueModerationJob(payload.targetType, payload.targetId).catch(() => {});

    res.status(201).json({ report });
  } catch (err) {
    next(err);
  }
});

moderationRouter.get('/queue', requireModAuth, async (_req, res, next) => {
  try {
    const [pendingStories, openReports] = await Promise.all([
      pool.query(
        `SELECT id, category, title, status, created_at AS "createdAt"
         FROM stories
         WHERE status IN ('pending', 'escalated')
         ORDER BY created_at ASC
         LIMIT 50`,
      ),
      pool.query(
        `SELECT id, target_type AS "targetType", target_id AS "targetId", reason, status, created_at AS "createdAt"
         FROM moderation_reports
         WHERE status IN ('open', 'reviewing')
         ORDER BY created_at ASC
         LIMIT 50`,
      ),
    ]);

    res.json({
      pendingStories: pendingStories.rows,
      openReports: openReports.rows,
    });
  } catch (err) {
    next(err);
  }
});

moderationRouter.post(
  '/stories/:id/review',
  requireModAuth,
  async (req, res, next) => {
    try {
      const { action, note } = ReviewModerationDecisionSchema.parse(req.body);
      const nextStatus =
        action === 'approve'
          ? 'approved'
          : action === 'escalate'
            ? 'escalated'
            : 'rejected';

      await pool.query(
        `UPDATE stories SET status = $1, reviewed_at = NOW() WHERE id = $2`,
        [nextStatus, req.params.id],
      );

      await pool.query(
        `INSERT INTO moderation_audit_logs (actor_role, action, target_type, target_id, note)
         VALUES ('moderator', $1, 'story', $2, $3)`,
        [action, req.params.id, note ?? null],
      );

      res.json({ id: req.params.id, status: nextStatus });
    } catch (err) {
      next(err);
    }
  },
);
