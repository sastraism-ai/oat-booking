import { readFile } from "node:fs/promises";
import path from "node:path";
import { nanoid } from "nanoid";
import QRCode from "qrcode";
import { prisma } from "../../config/prisma";
import { redis } from "../../config/redis";
import { HttpError } from "../../utils/errors";
import { sanitizeString } from "../../utils/sanitize";
import { now } from "../../utils/time";
import { normalizeRegistrationNumber } from "../auth/auth.service";
import { isEventLiveForBooking } from "../events/events.service";
import { activeKey, admittedKey, sessionKey } from "../queue/queue.keys";

const submissionLockKey = (sessionId: string) => `booking:lock:${sessionId}`;
const qrLogoPath = path.resolve(__dirname, "../../../../web/public/oat-logo.png");
const qrLogoSizeRatio = 0.18;
const qrLogoPaddingRatio = 0.035;

let cachedQrLogoDataUrl: string | null = null;

const getQrLogoDataUrl = async () => {
  if (cachedQrLogoDataUrl) return cachedQrLogoDataUrl;

  const logoBuffer = await readFile(qrLogoPath);
  cachedQrLogoDataUrl = `data:image/png;base64,${logoBuffer.toString("base64")}`;
  return cachedQrLogoDataUrl;
};

const buildBrandedQrDataUrl = async (qrPayload: string) => {
  const [svgMarkup, logoDataUrl] = await Promise.all([
    QRCode.toString(qrPayload, {
      type: "svg",
      errorCorrectionLevel: "H",
      margin: 1,
      width: 280,
      color: {
        dark: "#000000",
        light: "#FFFFFF"
      }
    }),
    getQrLogoDataUrl()
  ]);

  const viewBoxMatch = svgMarkup.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const qrWidth = Number(viewBoxMatch?.[1] || 280);
  const qrHeight = Number(viewBoxMatch?.[2] || 280);
  const logoSize = qrWidth * qrLogoSizeRatio;
  const logoPadding = qrWidth * qrLogoPaddingRatio;
  const logoFrameSize = logoSize + logoPadding * 2;
  const logoX = (qrWidth - logoSize) / 2;
  const logoY = (qrHeight - logoSize) / 2;
  const logoFrameX = (qrWidth - logoFrameSize) / 2;
  const logoFrameY = (qrHeight - logoFrameSize) / 2;
  const logoFrameRadius = qrWidth * 0.04;

  const brandedSvg = svgMarkup.replace(
    "</svg>",
    [
      `<rect x="${logoFrameX}" y="${logoFrameY}" width="${logoFrameSize}" height="${logoFrameSize}" rx="${logoFrameRadius}" ry="${logoFrameRadius}" fill="#FFFFFF" />`,
      `<image href="${logoDataUrl}" x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" />`,
      "</svg>"
    ].join("")
  );

  return `data:image/svg+xml;base64,${Buffer.from(brandedSvg).toString("base64")}`;
};

const parseQrPayload = (value: string) => {
  const trimmed = value.trim();

  try {
    const parsed = JSON.parse(trimmed);
    return {
      bookingId: String(parsed.bookingId || ""),
      scanToken: parsed.scanToken ? String(parsed.scanToken) : null
    };
  } catch {
    return { bookingId: trimmed, scanToken: null };
  }
};

export const getBookingSession = async (userId: string, eventId: string) => {
  const sessionId = await redis.get(admittedKey(eventId, userId));
  if (!sessionId) return null;

  const data = await redis.hGetAll(sessionKey(sessionId));
  if (!data.expiresAt) return null;

  return { sessionId, expiresAt: data.expiresAt };
};

export const getBookingTimer = async (userId: string, eventId: string) => {
  const session = await getBookingSession(userId, eventId);
  if (!session) return null;

  const expiresAt = new Date(session.expiresAt);
  const remainingMs = expiresAt.getTime() - Date.now();
  return {
    expiresAt: expiresAt.toISOString(),
    remainingSeconds: Math.max(0, Math.ceil(remainingMs / 1000))
  };
};

export const submitBooking = async (
  userId: string,
  authSessionId: string,
  eventId: string,
  payload: {
    attendeeName: string;
    registrationNumber: string;
    branch: string;
    department: string;
    year: string;
  }
) => {
  const session = await getBookingSession(userId, eventId);
  if (!session) {
    throw new HttpError(401, "Booking session missing", "SESSION_MISSING");
  }

  const expiresAt = new Date(session.expiresAt);
  if (expiresAt < now()) {
    throw new HttpError(401, "Booking window expired", "BOOKING_WINDOW_EXPIRED");
  }

  const lock = await redis.set(submissionLockKey(session.sessionId), "1", {
    NX: true,
    EX: 60
  });
  if (!lock) {
    throw new HttpError(409, "Booking already submitted", "DUPLICATE_SUBMIT");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new HttpError(401, "User session invalid", "SESSION_INVALID");
  }

  const normalizedRegistrationNumber = normalizeRegistrationNumber(payload.registrationNumber);
  if (normalizedRegistrationNumber !== user.registrationNumber) {
    throw new HttpError(
      400,
      "Registration number does not match the active booking session.",
      "REGISTRATION_MISMATCH"
    );
  }

  const bookingId = nanoid(12).toUpperCase();
  const scanToken = nanoid(18);
  const qrPayload = JSON.stringify({
    bookingId,
    eventId,
    registrationNumber: normalizedRegistrationNumber,
    scanToken
  });

  const result = await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) throw new HttpError(404, "Event not found", "EVENT_NOT_FOUND");
    if (!isEventLiveForBooking(event)) {
      throw new HttpError(403, "Booking closed", "BOOKING_CLOSED");
    }

    const existing = await tx.booking.findFirst({
      where: { registrationNumber: normalizedRegistrationNumber }
    });
    if (existing) {
      throw new HttpError(
        409,
        "This registration number has already used its booking chance.",
        "REGISTRATION_ALREADY_BOOKED"
      );
    }

    await tx.user.update({
      where: { id: userId },
      data: {
        attendeeName: sanitizeString(payload.attendeeName),
        branch: sanitizeString(payload.branch),
        department: sanitizeString(payload.department),
        year: sanitizeString(payload.year)
      }
    });

    const booking = await tx.booking.create({
      data: {
        id: bookingId,
        userId,
        eventId,
        attendeeName: sanitizeString(payload.attendeeName),
        registrationNumber: normalizedRegistrationNumber,
        branch: sanitizeString(payload.branch),
        department: sanitizeString(payload.department),
        year: sanitizeString(payload.year)
      }
    });

    const updatedEvent = await tx.event.update({
      where: { id: eventId },
      data: {
        availableSeats: { decrement: 1 },
        status: event.availableSeats - 1 <= 0 ? "SOLD_OUT" : event.status
      }
    });

    await tx.bookingQrMetadata.create({
      data: {
        bookingId: booking.id,
        scanToken,
        qrData: qrPayload
      }
    });

    await tx.bookingSession.update({
      where: { id: session.sessionId },
      data: { status: "COMPLETED" }
    });

    await tx.authSession.update({
      where: { id: authSessionId },
      data: { forceLogoutAt: null }
    });

    await tx.auditLog.create({
      data: {
        action: "BOOKING_CREATE",
        entity: "Booking",
        entityId: booking.id,
        actorId: userId,
        meta: { eventId, registrationNumber: normalizedRegistrationNumber }
      }
    });

    return { booking, event: updatedEvent };
  });

  const qrDataUrl = await buildBrandedQrDataUrl(qrPayload);

  await redis.del(admittedKey(eventId, userId));
  await redis.del(sessionKey(session.sessionId));
  await redis.zRem(activeKey(eventId), session.sessionId);

  return {
    bookingId: result.booking.id,
    qrDataUrl,
    eventTitle: result.event.title,
    bookingTimestamp: result.booking.createdAt.toISOString()
  };
};

export const getBooking = async (bookingId: string) => {
  return prisma.booking.findUnique({
    where: { id: bookingId },
    include: { event: true, qr: true }
  });
};

export const getBookingQr = async (bookingId: string) => {
  const qr = await prisma.bookingQrMetadata.findUnique({ where: { bookingId } });
  if (!qr) return null;
  return buildBrandedQrDataUrl(qr.qrData);
};

const getBookingForQrPayload = async (qrPayload: string) => {
  const { bookingId, scanToken } = parseQrPayload(qrPayload);
  if (!bookingId) {
    throw new HttpError(400, "Invalid QR payload", "INVALID_QR");
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { event: true, qr: true }
  });
  if (!booking || !booking.qr) {
    throw new HttpError(404, "Booking not found", "NOT_FOUND");
  }

  if (scanToken && booking.qr.scanToken !== scanToken) {
    throw new HttpError(400, "QR token mismatch", "INVALID_QR");
  }

  return booking;
};

export const previewBookingQr = async (_agentId: string, qrPayload: string) => {
  const booking = await getBookingForQrPayload(qrPayload);

  return {
    valid: true,
    bookingId: booking.id,
    alreadyCheckedIn: Boolean(booking.checkedInAt),
    attendeeName: booking.attendeeName,
    registrationNumber: booking.registrationNumber,
    eventTitle: booking.event.title,
    checkedInAt: booking.checkedInAt?.toISOString() ?? null,
    scanCount: booking.scanCount
  };
};

export const allowBookingEntry = async (agentId: string, qrPayload: string) => {
  const booking = await getBookingForQrPayload(qrPayload);

  const alreadyCheckedIn = Boolean(booking.checkedInAt);
  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: {
      checkedInAt: booking.checkedInAt ?? now(),
      checkedInByAgentId: booking.checkedInByAgentId ?? agentId,
      scanCount: { increment: 1 }
    }
  });

  await prisma.auditLog.create({
    data: {
      action: "BOOKING_VERIFY",
      entity: "Booking",
      entityId: booking.id,
      actorId: agentId,
      meta: { alreadyCheckedIn }
    }
  });

  return {
    valid: true,
    bookingId: booking.id,
    alreadyCheckedIn,
    attendeeName: booking.attendeeName,
    registrationNumber: booking.registrationNumber,
    eventTitle: booking.event.title,
    checkedInAt: updated.checkedInAt?.toISOString() ?? null,
    scanCount: updated.scanCount
  };
};
