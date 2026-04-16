import { z } from "zod";

const bannerUrlSchema = z
  .string()
  .trim()
  .refine((value) => value.startsWith("/") || /^https?:\/\//.test(value), "Banner URL must be absolute or an uploaded asset path.");

const baseEventSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(2),
  date: z.string().min(4),
  time: z.string().min(3),
  venue: z.string().min(2),
  bannerUrl: bannerUrlSchema.optional().nullable(),
  totalSeats: z.number().int().positive(),
  availableSeats: z.number().int().nonnegative().optional(),
  bookingStartsAt: z.string().datetime().optional().nullable(),
  maxActiveBookings: z.number().int().positive().max(100).optional(),
  status: z.enum(["DRAFT", "OPEN", "CLOSED", "SOLD_OUT"]).optional(),
  bookingOpen: z.boolean().optional()
});

export const createEventSchema = z.object({
  body: baseEventSchema
});

export const updateEventSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: baseEventSchema.partial()
});

export const deleteEventSchema = z.object({
  params: z.object({ id: z.string().uuid() })
});

export const exportBookingsSchema = z.object({
  params: z.object({ id: z.string().uuid() })
});

export const listEventBookingsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  query: z.object({
    search: z.string().trim().max(40).optional()
  })
});

export const cancelBookingSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    bookingId: z.string().min(6)
  })
});
