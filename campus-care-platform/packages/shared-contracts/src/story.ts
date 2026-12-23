import { z } from 'zod';
import { StoryCategorySchema, StoryStatusSchema } from './enums.js';

export const CreateStorySchema = z.object({
  category: StoryCategorySchema,
  title: z.string().trim().min(3).max(140),
  body: z.string().trim().min(10).max(3000),
  takeaway: z.string().trim().max(500).optional(),
});
export type CreateStory = z.infer<typeof CreateStorySchema>;

export const StoryDtoSchema = z.object({
  id: z.string().uuid(),
  category: StoryCategorySchema,
  title: z.string(),
  body: z.string(),
  takeaway: z.string().nullable(),
  status: StoryStatusSchema,
  createdAt: z.string().datetime(),
});
export type StoryDto = z.infer<typeof StoryDtoSchema>;
