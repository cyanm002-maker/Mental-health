import { z } from 'zod';
import { CrisisScopeSchema } from './enums.js';

export const CrisisResourceSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  hours: z.string(),
  scope: CrisisScopeSchema,
  description: z.string(),
  priority: z.number().int(),
});
export type CrisisResource = z.infer<typeof CrisisResourceSchema>;

export const CrisisResourcesResponseSchema = z.object({
  disclaimer: z.string(),
  resources: z.array(CrisisResourceSchema),
});
export type CrisisResourcesResponse = z.infer<typeof CrisisResourcesResponseSchema>;
