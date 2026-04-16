import { nanoid } from "nanoid";
import { prisma } from "../../config/prisma";
import { redis } from "../../config/redis";
import { env } from "../../config/env";
import { logger } from "../../config/logger";
import { addSeconds, now } from "../../utils/time";
import { activeKey, admittedKey, lockKey, queueKey, queueSessionKey, sessionKey, userQueueKey } from "./queue.keys";
import { cleanupExpiredSessions } from "./queue.service";
import { isEventLiveForBooking } from "../events/events.service";

const releaseLockScript = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
end
return 0
`;

const acquireLock = async (key: string, token: string, ttlMs: number) => {
  const res = await redis.set(key, token, { NX: true, PX: ttlMs });
  return res === "OK";
};

const releaseLock = async (key: string, token: string) => {
  await redis.eval(releaseLockScript, {
    keys: [key],
    arguments: [token]
  });
};

const admitUser = async (userId: string, eventId: string, authSessionId: string) => {
  const sessionId = nanoid(20);
  const sessionExpiresAt = addSeconds(now(), env.BOOKING_WINDOW_SECONDS);

    await prisma.$transaction(async (tx) => {
      await tx.bookingSession.create({
        data: {
        id: sessionId,
        userId,
        eventId,
        expiresAt: sessionExpiresAt,
        status: "ACTIVE"
      }
    });

      await tx.authSession.update({
        where: { id: authSessionId },
        data: { forceLogoutAt: sessionExpiresAt }
      });

      await tx.queueEntry.create({
        data: {
          userId,
          eventId,
          status: "ADMITTED",
          admittedAt: now()
        }
      });
    });

  const expiresAtMs = sessionExpiresAt.getTime();
  await redis.multi()
    .zRem(queueKey(eventId), userId)
    .del(userQueueKey(eventId, userId))
    .del(queueSessionKey(eventId, userId))
    .set(admittedKey(eventId, userId), sessionId, { EX: env.BOOKING_WINDOW_SECONDS })
    .hSet(sessionKey(sessionId), {
      userId,
      eventId,
      expiresAt: sessionExpiresAt.toISOString()
    })
    .expire(sessionKey(sessionId), env.BOOKING_WINDOW_SECONDS)
    .zAdd(activeKey(eventId), [{ score: expiresAtMs, value: sessionId }])
    .exec();

  return sessionId;
};

const processEventQueue = async (eventId: string) => {
  const lockToken = nanoid(10);
  const lock = await acquireLock(lockKey(eventId), lockToken, env.QUEUE_WORKER_LOCK_MS);
  if (!lock) return;

  try {
    await cleanupExpiredSessions(eventId);

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event || !isEventLiveForBooking(event)) {
      return;
    }

    const activeCount = await redis.zCard(activeKey(eventId));
    const maxActiveBookings = Math.min(env.QUEUE_MAX_ACTIVE, event.maxActiveBookings);
    const capacity = Math.min(maxActiveBookings - activeCount, event.availableSeats);
    if (capacity <= 0) return;

    const candidateUsers = await redis.zRange(queueKey(eventId), 0, capacity - 1);
    for (const userId of candidateUsers) {
      const alreadyAdmitted = await redis.get(admittedKey(eventId, userId));
      if (alreadyAdmitted) {
        await redis.zRem(queueKey(eventId), userId);
        await redis.del(userQueueKey(eventId, userId));
        await redis.del(queueSessionKey(eventId, userId));
        continue;
      }

      const authSessionId = await redis.get(queueSessionKey(eventId, userId));
      if (!authSessionId) {
        await redis.zRem(queueKey(eventId), userId);
        await redis.del(userQueueKey(eventId, userId));
        continue;
      }

      try {
        await admitUser(userId, eventId, authSessionId);
      } catch (err) {
        logger.error(err, "Failed to admit user");
      }
    }
  } finally {
    await releaseLock(lockKey(eventId), lockToken);
  }
};

export const startQueueWorker = () => {
  if (!env.QUEUE_WORKER_ENABLED) {
    logger.info("Queue worker disabled");
    return;
  }

  const tick = async () => {
    const events = await prisma.event.findMany({
      where: { status: "OPEN", bookingOpen: true }
    });

    for (const event of events) {
      await processEventQueue(event.id);
    }
  };

  tick().catch((err) => logger.error(err, "Queue worker tick failed"));
  setInterval(() => {
    tick().catch((err) => logger.error(err, "Queue worker tick failed"));
  }, env.QUEUE_WORKER_INTERVAL_MS);

  logger.info("Queue worker started");
};
