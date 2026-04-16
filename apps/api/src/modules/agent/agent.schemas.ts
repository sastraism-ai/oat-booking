import { z } from "zod";

export const agentLoginSchema = z.object({
  body: z.object({
    username: z.string().min(2).max(40),
    secretCode: z.string().min(6)
  })
});
