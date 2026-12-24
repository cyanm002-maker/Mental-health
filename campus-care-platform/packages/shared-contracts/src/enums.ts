import { z } from 'zod';

export const StoryCategorySchema = z.enum([
  'exams',
  'placements',
  'burnout',
  'social',
  'other',
]);
export type StoryCategory = z.infer<typeof StoryCategorySchema>;

export const StoryStatusSchema = z.enum([
  'pending',
  'approved',
  'rejected',
  'escalated',
]);
export type StoryStatus = z.infer<typeof StoryStatusSchema>;

export const RoomMessageStatusSchema = z.enum(['visible', 'hidden', 'removed']);
export type RoomMessageStatus = z.infer<typeof RoomMessageStatusSchema>;

export const ModerationTargetTypeSchema = z.enum(['room_message', 'story']);
export type ModerationTargetType = z.infer<typeof ModerationTargetTypeSchema>;

export const ModerationReasonSchema = z.enum([
  'harassment',
  'self_harm_distress',
  'spam',
  'pii_exposure',
  'other',
]);
export type ModerationReason = z.infer<typeof ModerationReasonSchema>;

export const ModerationReportStatusSchema = z.enum([
  'open',
  'reviewing',
  'resolved',
  'dismissed',
]);
export type ModerationReportStatus = z.infer<typeof ModerationReportStatusSchema>;

export const ModerationActionSchema = z.enum([
  'approve',
  'reject',
  'hide',
  'remove',
  'escalate',
  'dismiss',
]);
export type ModerationAction = z.infer<typeof ModerationActionSchema>;

export const CrisisScopeSchema = z.enum(['national', 'campus', 'emergency']);
export type CrisisScope = z.infer<typeof CrisisScopeSchema>;

export const VisibilityModeEnum = z.enum(['anonymous', 'visible']);
export type VisibilityMode = z.infer<typeof VisibilityModeEnum>;

export const UserRoleEnum = z.enum(['student_opt_in', 'moderator', 'counsellor']);
export type UserRole = z.infer<typeof UserRoleEnum>;

export const ApiErrorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'UNAUTHORIZED_ANON',
  'UNAUTHORIZED_USER',
  'UNAUTHORIZED_MOD',
  'NOT_FOUND',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
]);
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;
