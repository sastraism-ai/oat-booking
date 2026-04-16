import { z } from "zod";

const requiredTrimmed = z.string().min(1).transform((val) => val.trim());

export const bookingSubmitSchema = z.object({
  body: z.object({
    eventId: z.string().uuid(),
    attendeeName: requiredTrimmed,
    registrationNumber: z
      .string()
      .regex(/^\d{9}$/, "Registration number must be exactly 9 digits")
      .transform((val) => val.trim()),
    branch: requiredTrimmed,
    department: requiredTrimmed,
    year: requiredTrimmed
  })
});

export const bookingSessionSchema = z.object({
  query: z.object({
    eventId: z.string().uuid()
  })
});

export const bookingTimerSchema = bookingSessionSchema;

export const bookingIdSchema = z.object({
  params: z.object({
    id: z.string().min(6)
  })
});

export const bookingVerifySchema = z.object({
  body: z.object({
    qrPayload: z.string().min(6)
  })
});
