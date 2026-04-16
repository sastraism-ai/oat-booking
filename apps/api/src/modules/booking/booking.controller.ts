import { Request, Response } from "express";
import { HttpError } from "../../utils/errors";
import {
  allowBookingEntry,
  getBooking,
  getBookingQr,
  getBookingSession,
  getBookingTimer,
  previewBookingQr,
  submitBooking
} from "./booking.service";

export const bookingSessionHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { eventId } = req.query as { eventId: string };
  const session = await getBookingSession(req.user.id, eventId);
  if (!session) {
    return res.json({ active: false });
  }
  res.json({ active: true, session });
};

export const bookingTimerHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { eventId } = req.query as { eventId: string };
  const timer = await getBookingTimer(req.user.id, eventId);
  if (!timer) {
    return res.json({ active: false });
  }
  res.json({ active: true, timer });
};

export const submitBookingHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { eventId, attendeeName, registrationNumber, branch, department, year } = req.body;
  const result = await submitBooking(
    req.user.id,
    req.user.sessionId,
    eventId,
    {
      attendeeName,
      registrationNumber,
      branch,
      department,
      year
    }
  );

  res.json({
    status: "BOOKED",
    bookingId: result.bookingId,
    qrDataUrl: result.qrDataUrl,
    eventTitle: result.eventTitle,
    bookingTimestamp: result.bookingTimestamp
  });
};

export const getBookingHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { id } = req.params;
  const booking = await getBooking(id);
  if (!booking) throw new HttpError(404, "Booking not found", "NOT_FOUND");

  if (req.user.role === "USER" && booking.userId !== req.user.id) {
    throw new HttpError(403, "Forbidden", "FORBIDDEN");
  }

  res.json({
    id: booking.id,
    eventId: booking.eventId,
    eventTitle: booking.event.title,
    eventDate: booking.event.date,
    eventTime: booking.event.time,
    venue: booking.event.venue,
    attendeeName: booking.attendeeName,
    registrationNumber: booking.registrationNumber,
    branch: booking.branch,
    department: booking.department,
    year: booking.year,
    bookingTimestamp: booking.createdAt.toISOString(),
    qrData: booking.qr?.qrData ?? null,
    checkedInAt: booking.checkedInAt?.toISOString() ?? null,
    scanCount: booking.scanCount
  });
};

export const getBookingQrHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { id } = req.params;
  const booking = await getBooking(id);
  if (!booking) throw new HttpError(404, "Booking not found", "NOT_FOUND");
  if (req.user.role === "USER" && booking.userId !== req.user.id) {
    throw new HttpError(403, "Forbidden", "FORBIDDEN");
  }

  const qrDataUrl = await getBookingQr(id);
  if (!qrDataUrl) throw new HttpError(404, "QR not found", "QR_NOT_FOUND");

  res.json({ qrDataUrl });
};

export const verifyBookingHandler = async (req: Request, res: Response) => {
  return allowBookingHandler(req, res);
};

export const previewBookingHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { qrPayload } = req.body;
  const result = await previewBookingQr(req.user.id, qrPayload);
  res.json(result);
};

export const allowBookingHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { qrPayload } = req.body;
  const result = await allowBookingEntry(req.user.id, qrPayload);
  res.json(result);
};
