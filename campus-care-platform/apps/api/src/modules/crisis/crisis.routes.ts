import { Router } from 'express';
import type { CrisisResource } from '@campuscare/shared-contracts';
import { SAFETY_CONSTANTS } from '../../config/env.js';
import { pool } from '../../db/pool.js';

export const crisisRouter = Router();

const FALLBACK_RESOURCES: CrisisResource[] = [
  {
    id: 'tele-manas-14416',
    name: 'Tele-MANAS (National Tele-Mental Health Programme)',
    phone: '14416',
    hours: '24/7 (Free & Multilingual)',
    scope: 'national',
    description:
      'Government of India 24/7 mental health helpline (alternate toll-free: 1800-891-4416).',
    priority: 1,
  },
];

/**
 * Independent crisis & helpline route.
 * Safety rule: Must NEVER depend on chat rooms, Redis, or moderation queues.
 */
crisisRouter.get('/resources', async (_req, res) => {
  try {
    const result = await pool.query<{
      id: string;
      name: string;
      phone: string;
      hours: string;
      scope: 'national' | 'campus' | 'emergency';
      description: string;
      priority: number;
    }>(
      `SELECT id, name, phone, hours, scope, description, priority
       FROM crisis_resources
       WHERE is_active = TRUE
       ORDER BY priority ASC`,
    );

    const resources =
      result.rows.length > 0 ? result.rows : FALLBACK_RESOURCES;

    res.json({
      disclaimer: SAFETY_CONSTANTS.NON_CLINICAL_DISCLAIMER,
      resources,
    });
  } catch {
    // Always return Tele-MANAS 14416 even if the database is temporarily unavailable
    res.json({
      disclaimer: SAFETY_CONSTANTS.NON_CLINICAL_DISCLAIMER,
      resources: FALLBACK_RESOURCES,
    });
  }
});
