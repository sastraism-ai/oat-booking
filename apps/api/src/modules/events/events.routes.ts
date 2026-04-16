import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import {
  cancelBookingSchema,
  createEventSchema,
  deleteEventSchema,
  exportBookingsSchema,
  listEventBookingsSchema,
  updateEventSchema
} from "./events.schemas";
import {
  agentEventsHandler,
  cancelEventBookingHandler,
  createEventHandler,
  deleteEventHandler,
  exportEventBookingsHandler,
  listEventBookingsHandler,
  publicEventsHandler,
  updateEventHandler
} from "./events.controller";

export const publicEventsRouter = Router();
export const agentEventsRouter = Router();

publicEventsRouter.get("/public", publicEventsHandler);

agentEventsRouter.get("/", authenticate, requireRole(["AGENT", "ADMIN"]), agentEventsHandler);
agentEventsRouter.post("/", authenticate, requireRole(["AGENT", "ADMIN"]), validate(createEventSchema), createEventHandler);
agentEventsRouter.get(
  "/:id/bookings",
  authenticate,
  requireRole(["AGENT", "ADMIN"]),
  validate(listEventBookingsSchema),
  listEventBookingsHandler
);
agentEventsRouter.get(
  "/:id/bookings/export",
  authenticate,
  requireRole(["AGENT", "ADMIN"]),
  validate(exportBookingsSchema),
  exportEventBookingsHandler
);
agentEventsRouter.delete(
  "/:id/bookings/:bookingId",
  authenticate,
  requireRole(["AGENT", "ADMIN"]),
  validate(cancelBookingSchema),
  cancelEventBookingHandler
);
agentEventsRouter.put(
  "/:id",
  authenticate,
  requireRole(["AGENT", "ADMIN"]),
  validate(updateEventSchema),
  updateEventHandler
);
agentEventsRouter.delete(
  "/:id",
  authenticate,
  requireRole(["AGENT", "ADMIN"]),
  validate(deleteEventSchema),
  deleteEventHandler
);
