import { Router, type Request, type Response } from 'express';
import { IssueSessionRequestSchema } from '@campuscare/shared-contracts';
import { issueAnonToken } from './session.service.js';

export const sessionsRouter = Router();

/**
 * Issues an ephemeral anonymous session token (zero login).
 * Supports both /anon and /anonymous paths.
 * Privacy rule: Never stores or links campus emails, student IDs, or raw IPs.
 */
function handleIssueAnon(req: Request, res: Response): void {
  const { entrySlug } = IssueSessionRequestSchema.parse(req.body ?? {});
  const session = issueAnonToken(entrySlug);
  res.status(201).json(session);
}

sessionsRouter.post('/anon', handleIssueAnon);
sessionsRouter.post('/anonymous', handleIssueAnon);
