import { prisma } from "../../config/prisma";
import { redis } from "../../config/redis";
import { HttpError } from "../../utils/errors";
import { sanitizeString } from "../../utils/sanitize";
import { now } from "../../utils/time";
import { logAudit } from "../../utils/audit";
import {
  activeKey,
  admittedKey,
  lockKey,
  queueKey,
  queueSessionKey,
  sessionKey,
  userQueueKey
} from "../queue/queue.keys";

const parseDateTime = (value: string) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new HttpError(400, "Invalid ticket live time", "INVALID_BOOKING_START");
  }
  return parsed;
};

const toPublicEvent = (event: any) => ({
  ...event,
  bookingStartsAt: event.bookingOpen ? event.bookingStartsAt.toISOString() : null
});

const csvEscape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

const fileSlug = (value: string) =>
  sanitizeString(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "event";

const clearEventRuntimeState = async (
  eventId: string,
  admittedSessions: Array<{ id: string; userId: string }>
) => {
  const queuedUserIds = await redis.zRange(queueKey(eventId), 0, -1);
  const keysToDelete = new Set<string>([
    queueKey(eventId),
    activeKey(eventId),
    lockKey(eventId)
  ]);

  for (const userId of queuedUserIds) {
    keysToDelete.add(userQueueKey(eventId, userId));
    keysToDelete.add(queueSessionKey(eventId, userId));
    keysToDelete.add(admittedKey(eventId, userId));
  }

  for (const session of admittedSessions) {
    keysToDelete.add(admittedKey(eventId, session.userId));
    keysToDelete.add(sessionKey(session.id));
  }

  if (keysToDelete.size > 0) {
    await redis.del([...keysToDelete]);
  }
};

export const isEventLiveForBooking = (event: {
  bookingOpen: boolean;
  status: string;
  availableSeats: number;
  bookingStartsAt: Date;
}) =>
  event.bookingOpen &&
  event.status === "OPEN" &&
  event.availableSeats > 0 &&
  event.bookingStartsAt <= now();

export const listPublicEvents = async () => {
  const events = await prisma.event.findMany({
    where: { status: { not: "DRAFT" } },
    orderBy: [{ bookingStartsAt: "asc" }, { createdAt: "desc" }]
  });

  return events.map(toPublicEvent);
};

export const listAgentEvents = async () => {
  const events = await prisma.event.findMany({
    orderBy: [{ bookingStartsAt: "asc" }, { createdAt: "desc" }]
  });
  return events.map(toPublicEvent);
};

export const createEvent = async (payload: any, actorId: string) => {
  const availableSeats = payload.availableSeats ?? payload.totalSeats;
  if (availableSeats > payload.totalSeats) {
    throw new HttpError(400, "Available seats cannot exceed total seats", "INVALID_SEATS");
  }

  const bookingStartsAt = payload.bookingStartsAt ? parseDateTime(payload.bookingStartsAt) : now();

  const event = await prisma.event.create({
    data: {
      title: sanitizeString(payload.title),
      description: sanitizeString(payload.description),
      date: payload.date,
      time: payload.time,
      venue: sanitizeString(payload.venue),
      bannerUrl: payload.bannerUrl ?? null,
      totalSeats: payload.totalSeats,
      availableSeats,
      bookingStartsAt,
      maxActiveBookings: payload.maxActiveBookings ?? 100,
      status: payload.status ?? "DRAFT",
      bookingOpen: payload.bookingOpen ?? false
    }
  });

  await prisma.eventCapacityHistory.create({
    data: {
      eventId: event.id,
      delta: availableSeats,
      reason: "INITIAL",
      actorId
    }
  });

  await logAudit({
    action: "EVENT_CREATE",
    entity: "Event",
    entityId: event.id,
    actorId,
    meta: { title: event.title, bookingStartsAt: event.bookingStartsAt.toISOString() }
  });

  return toPublicEvent(event);
};

export const updateEvent = async (id: string, payload: any, actorId: string) => {
  const current = await prisma.event.findUnique({ where: { id } });
  if (!current) throw new HttpError(404, "Event not found", "EVENT_NOT_FOUND");

  const nextTotal = payload.totalSeats ?? current.totalSeats;
  const nextAvailable = payload.availableSeats ?? current.availableSeats;
  if (nextAvailable > nextTotal) {
    throw new HttpError(400, "Available seats cannot exceed total seats", "INVALID_SEATS");
  }

  const computedStatus = nextAvailable <= 0 ? "SOLD_OUT" : payload.status ?? current.status;

  const updated = await prisma.event.update({
    where: { id },
    data: {
      title: payload.title ? sanitizeString(payload.title) : undefined,
      description: payload.description ? sanitizeString(payload.description) : undefined,
      date: payload.date ?? undefined,
      time: payload.time ?? undefined,
      venue: payload.venue ? sanitizeString(payload.venue) : undefined,
      bannerUrl: payload.bannerUrl === undefined ? undefined : payload.bannerUrl,
      totalSeats: payload.totalSeats ?? undefined,
      availableSeats: payload.availableSeats ?? undefined,
      bookingStartsAt: payload.bookingStartsAt ? parseDateTime(payload.bookingStartsAt) : undefined,
      maxActiveBookings: payload.maxActiveBookings ?? undefined,
      status: computedStatus,
      bookingOpen: payload.bookingOpen ?? current.bookingOpen
    }
  });

  if (payload.availableSeats !== undefined || payload.totalSeats !== undefined) {
    await prisma.eventCapacityHistory.create({
      data: {
        eventId: id,
        delta: nextAvailable - current.availableSeats,
        reason: "MANUAL_UPDATE",
        actorId
      }
    });
  }

  await logAudit({
    action: "EVENT_UPDATE",
    entity: "Event",
    entityId: id,
    actorId,
    meta: {
      title: updated.title,
      bookingStartsAt: updated.bookingStartsAt.toISOString(),
      availableSeats: updated.availableSeats
    }
  });

  return toPublicEvent(updated);
};

export const deleteEvent = async (id: string, actorId: string) => {
  const event = await prisma.event.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          bookings: true
        }
      }
    }
  });

  if (!event) {
    throw new HttpError(404, "Event not found", "EVENT_NOT_FOUND");
  }

  if (event._count.bookings > 0) {
    throw new HttpError(
      409,
      "This event already has bookings. Cancel the booked passes first before deleting the event.",
      "EVENT_HAS_BOOKINGS"
    );
  }

  const activeSessions = await prisma.bookingSession.findMany({
    where: { eventId: id },
    select: { id: true, userId: true }
  });

  const deleted = await prisma.$transaction(async (tx) => {
    await tx.bookingSession.deleteMany({ where: { eventId: id } });
    await tx.queueEntry.deleteMany({ where: { eventId: id } });
    await tx.eventCapacityHistory.deleteMany({ where: { eventId: id } });
    return tx.event.delete({ where: { id } });
  });

  await clearEventRuntimeState(id, activeSessions);

  await logAudit({
    action: "EVENT_DELETE",
    entity: "Event",
    entityId: id,
    actorId,
    meta: { title: deleted.title }
  });
  return deleted;
};

export const exportEventBookingsCsv = async (eventId: string) => {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, title: true }
  });

  if (!event) {
    throw new HttpError(404, "Event not found", "EVENT_NOT_FOUND");
  }

  const bookings = await prisma.booking.findMany({
    where: { eventId },
    orderBy: { createdAt: "asc" }
  });

  const headers = [
    "bookingId",
    "eventTitle",
    "attendeeName",
    "registrationNumber",
    "branch",
    "department",
    "year",
    "bookingTimestamp",
    "checkedInAt",
    "scanCount"
  ];

  const rows = bookings.map((booking) => [
    booking.id,
    event.title,
    booking.attendeeName,
    booking.registrationNumber,
    booking.branch,
    booking.department,
    booking.year,
    booking.createdAt.toISOString(),
    booking.checkedInAt?.toISOString() ?? "",
    booking.scanCount
  ]);

  const csv = [headers.join(","), ...rows.map((row) => row.map(csvEscape).join(","))].join("\n");

  return {
    fileName: `${fileSlug(event.title)}-bookings.csv`,
    csv
  };
};

export const listEventBookings = async (eventId: string, search?: string) => {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true }
  });

  if (!event) {
    throw new HttpError(404, "Event not found", "EVENT_NOT_FOUND");
  }

  const query = search?.trim();

  const bookings = await prisma.booking.findMany({
    where: {
      eventId,
      ...(query
        ? {
            OR: [
              { registrationNumber: { contains: query, mode: "insensitive" } },
              { attendeeName: { contains: query, mode: "insensitive" } }
            ]
          }
        : {})
    },
    orderBy: { createdAt: "desc" }
  });

  return bookings.map((booking) => ({
    id: booking.id,
    eventId: booking.eventId,
    attendeeName: booking.attendeeName,
    registrationNumber: booking.registrationNumber,
    branch: booking.branch,
    department: booking.department,
    year: booking.year,
    bookingTimestamp: booking.createdAt.toISOString(),
    checkedInAt: booking.checkedInAt?.toISOString() ?? null,
    scanCount: booking.scanCount
  }));
};

export const cancelEventBooking = async (eventId: string, bookingId: string, actorId: string) => {
  const result = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findFirst({
      where: { id: bookingId, eventId },
      include: { event: true, qr: true }
    });

    if (!booking) {
      throw new HttpError(404, "Booking not found", "BOOKING_NOT_FOUND");
    }

    if (booking.checkedInAt) {
      throw new HttpError(
        409,
        "This attendee has already been allowed through the gate and cannot be removed.",
        "BOOKING_ALREADY_CHECKED_IN"
      );
    }

    if (booking.qr) {
      await tx.bookingQrMetadata.delete({
        where: { bookingId: booking.id }
      });
    }

    await tx.booking.delete({
      where: { id: booking.id }
    });

    const updatedEvent = await tx.event.update({
      where: { id: eventId },
      data: {
        availableSeats: { increment: 1 },
        status: booking.event.status === "SOLD_OUT" ? "OPEN" : booking.event.status
      }
    });

    await tx.eventCapacityHistory.create({
      data: {
        eventId,
        delta: 1,
        reason: "BOOKING_CANCELLED",
        actorId
      }
    });

    await tx.auditLog.create({
      data: {
        action: "BOOKING_CANCEL",
        entity: "Booking",
        entityId: booking.id,
        actorId,
        meta: {
          eventId,
          registrationNumber: booking.registrationNumber,
          attendeeName: booking.attendeeName
        }
      }
    });

    return {
      bookingId: booking.id,
      availableSeats: updatedEvent.availableSeats
    };
  });

  return result;
};
