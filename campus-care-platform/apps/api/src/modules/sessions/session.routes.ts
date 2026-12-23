import { Router } from 'express';
import { IssueSessionRequestSchema } from '@campuscare/shared-contracts';
import { issueAnonToken } from './session.service.js';

export const sessionsRouter = Router();

/**
 * Issues an ephemeral anonymous session token.
 * Privacy rule: Never stores or links campus emails, student IDs, or raw IPs.
 */
sessionsRouter.post('/anonymous', (req, res) => {
  const { entrySlug } = IssueSessionRequestSchema.parse(req.body ?? {});
  const session = issueAnonToken(entrySlug);
  res.status(201).json(session);
});
