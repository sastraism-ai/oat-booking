import { prisma } from "../../config/prisma";
import { redis } from "../../config/redis";
import { env } from "../../config/env";
import { HttpError } from "../../utils/errors";
import {
  activeKey,
  admittedKey,
  queueKey,
  queueSessionKey,
  sessionKey,
  userQueueKey
} from "./queue.keys";
import { nanoid } from "nanoid";

const getAllowedActiveBookings = (event: { maxActiveBookings: number }) =>
  Math.min(env.QUEUE_MAX_ACTIVE, event.maxActiveBookings);

export const joinQueue = async (userId: string, eventId: string, authSessionId: string) => {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw new HttpError(404, "Event not found", "EVENT_NOT_FOUND");
  if (event.status !== "OPEN" || !event.bookingOpen) {
    throw new HttpError(403, "Bookings are currently closed", "BOOKING_CLOSED");
  }
  if (event.availableSeats <= 0) {
    throw new HttpError(409, "Sold out", "SOLD_OUT");
  }

  const existingToken = await redis.get(userQueueKey(eventId, userId));
  if (existingToken) {
    await redis.set(queueSessionKey(eventId, userId), authSessionId, {
      EX: env.SESSION_TTL_DAYS * 24 * 60 * 60
    });
    return { token: existingToken };
  }

  const token = nanoid(16);
  const score = Date.now();

  await redis
    .multi()
    .zAdd(queueKey(eventId), [{ score, value: userId }])
    .set(userQueueKey(eventId, userId), token)
    .set(queueSessionKey(eventId, userId), authSessionId, {
      EX: env.SESSION_TTL_DAYS * 24 * 60 * 60
    })
    .exec();

  await prisma.queueEntry.create({
    data: {
      userId,
      eventId,
      status: "WAITING"
    }
  });

  return { token };
};

export const cleanupExpiredSessions = async (eventId: string) => {
  const nowMs = Date.now();
  const expired = await redis.zRangeByScore(activeKey(eventId), 0, nowMs);
  if (!expired.length) return;

  await redis.zRemRangeByScore(activeKey(eventId), 0, nowMs);
  await prisma.bookingSession.updateMany({
    where: { id: { in: expired }, status: "ACTIVE" },
    data: { status: "EXPIRED" }
  });
};

export const getQueueStatus = async (userId: string, eventId: string) => {
  await cleanupExpiredSessions(eventId);

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw new HttpError(404, "Event not found", "EVENT_NOT_FOUND");

  const activeBookingSlots = await redis.zCard(activeKey(eventId));
  const maxActiveBookings = getAllowedActiveBookings(event);

  const admittedSession = await redis.get(admittedKey(eventId, userId));
  if (admittedSession) {
    const sessionData = await redis.hGetAll(sessionKey(admittedSession));
    return {
      status: "ADMITTED" as const,
      position: 0,
      ahead: 0,
      admittedAt: null,
      bookingExpiresAt: sessionData.expiresAt || null,
      event: {
        ...event,
        bookingStartsAt: event.bookingOpen ? event.bookingStartsAt.toISOString() : null
      },
      activeBookingSlots,
      maxActiveBookings
    };
  }

  const rank = await redis.zRank(queueKey(eventId), userId);
  if (rank === null) {
    return {
      status: "NOT_IN_QUEUE" as const,
      position: null,
      ahead: null,
      admittedAt: null,
      bookingExpiresAt: null,
      event: {
        ...event,
        bookingStartsAt: event.bookingOpen ? event.bookingStartsAt.toISOString() : null
      },
      activeBookingSlots,
      maxActiveBookings
    };
  }

  return {
    status: "WAITING" as const,
    position: rank + 1,
    ahead: rank,
    admittedAt: null,
    bookingExpiresAt: null,
    event: {
      ...event,
      bookingStartsAt: event.bookingOpen ? event.bookingStartsAt.toISOString() : null
    },
    activeBookingSlots,
    maxActiveBookings
  };
};

export const leaveQueue = async (userId: string, eventId: string) => {
  await redis
    .multi()
    .zRem(queueKey(eventId), userId)
    .del(userQueueKey(eventId, userId))
    .del(queueSessionKey(eventId, userId))
    .exec();

  return { status: "LEFT" };
};
