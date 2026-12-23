import { z } from 'zod';
import {
  ModerationActionSchema,
  ModerationReasonSchema,
  ModerationReportStatusSchema,
  ModerationTargetTypeSchema,
} from './enums.js';

export const CreateModerationReportSchema = z.object({
  targetType: ModerationTargetTypeSchema,
  targetId: z.string().uuid(),
  reason: ModerationReasonSchema,
});
export type CreateModerationReport = z.infer<typeof CreateModerationReportSchema>;

export const ModerationReportDtoSchema = z.object({
  id: z.string().uuid(),
  targetType: ModerationTargetTypeSchema,
  targetId: z.string().uuid(),
  reason: ModerationReasonSchema,
  status: ModerationReportStatusSchema,
  createdAt: z.string().datetime(),
});
export type ModerationReportDto = z.infer<typeof ModerationReportDtoSchema>;

export const ModerationJobPayloadSchema = z.object({
  jobId: z.string().uuid(),
  targetType: ModerationTargetTypeSchema,
  targetId: z.string().uuid(),
  attempt: z.number().int().nonnegative().default(0),
  enqueuedAt: z.string().datetime(),
});
export type ModerationJobPayload = z.infer<typeof ModerationJobPayloadSchema>;

export const ReviewModerationDecisionSchema = z.object({
  action: ModerationActionSchema,
  note: z.string().trim().max(500).optional(),
});
export type ReviewModerationDecision = z.infer<typeof ReviewModerationDecisionSchema>;
