import { Request, Response } from "express";
import { HttpError } from "../../utils/errors";
import {
  cancelEventBooking,
  createEvent,
  deleteEvent,
  exportEventBookingsCsv,
  listEventBookings,
  listAgentEvents,
  listPublicEvents,
  updateEvent
} from "./events.service";

export const publicEventsHandler = async (_req: Request, res: Response) => {
  const events = await listPublicEvents();
  res.json({ events });
};

export const agentEventsHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const events = await listAgentEvents();
  res.json({ events });
};

export const createEventHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const event = await createEvent(req.body, req.user.id);
  res.status(201).json({ event });
};

export const updateEventHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const event = await updateEvent(req.params.id, req.body, req.user.id);
  res.json({ event });
};

export const deleteEventHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  await deleteEvent(req.params.id, req.user.id);
  res.json({ status: "DELETED" });
};

export const exportEventBookingsHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { fileName, csv } = await exportEventBookingsCsv(req.params.id);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
  res.status(200).send(csv);
};

export const listEventBookingsHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const bookings = await listEventBookings(req.params.id, typeof req.query.search === "string" ? req.query.search : undefined);
  res.json({ bookings });
};

export const cancelEventBookingHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const result = await cancelEventBooking(req.params.id, req.params.bookingId, req.user.id);
  res.json({ status: "BOOKING_CANCELLED", ...result });
};
