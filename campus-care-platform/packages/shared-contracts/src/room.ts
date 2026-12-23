import { z } from 'zod';
import { RoomMessageStatusSchema } from './enums.js';

export const RoomSummarySchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1).max(64),
  title: z.string().min(1).max(120),
  description: z.string().min(1).max(500),
  isActive: z.boolean(),
});
export type RoomSummary = z.infer<typeof RoomSummarySchema>;

export const CreateRoomMessageSchema = z.object({
  body: z.string().trim().min(1).max(1000),
});
export type CreateRoomMessage = z.infer<typeof CreateRoomMessageSchema>;

export const RoomMessageSchema = z.object({
  id: z.string().uuid(),
  roomId: z.string().uuid(),
  body: z.string(),
  status: RoomMessageStatusSchema,
  createdAt: z.string().datetime(),
});
export type RoomMessage = z.infer<typeof RoomMessageSchema>;
