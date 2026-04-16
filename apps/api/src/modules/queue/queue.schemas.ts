import { z } from "zod";

export const joinQueueSchema = z.object({
  body: z.object({
    eventId: z.string().uuid()
  })
});

export const queueStatusSchema = z.object({
  query: z.object({
    eventId: z.string().uuid()
  })
});

export const leaveQueueSchema = z.object({
  body: z.object({
    eventId: z.string().uuid()
  })
});
