import { z } from "zod";

export const frontendErrorSchema = z.object({
  body: z.object({
    message: z.string().min(1),
    stack: z.string().optional().nullable(),
    route: z.string().optional().nullable(),
    source: z.string().optional().nullable(),
    userAgent: z.string().optional().nullable(),
    extra: z.record(z.any()).optional().nullable()
  })
});
