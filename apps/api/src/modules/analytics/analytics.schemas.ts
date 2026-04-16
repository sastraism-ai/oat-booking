import { z } from "zod";

export const analyticsSchema = z.object({
  query: z.object({
    eventId: z.string().uuid()
  })
});
