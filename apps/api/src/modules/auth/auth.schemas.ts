import { z } from "zod";

export const createSessionSchema = z.object({
  body: z.object({
    registrationNumber: z
      .string()
      .regex(/^\d{9}$/, "Registration number must be exactly 9 digits")
  })
});
