import { z } from "zod";

export const auditLogQuerySchema = z.object({
  query: z.object({
    eventId: z.string().uuid().optional(),
    limit: z.coerce.number().int().positive().max(50).optional()
  })
});
