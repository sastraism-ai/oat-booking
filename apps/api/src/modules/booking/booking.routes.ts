import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import {
  bookingIdSchema,
  bookingSessionSchema,
  bookingSubmitSchema,
  bookingTimerSchema,
  bookingVerifySchema
} from "./booking.schemas";
import {
  allowBookingHandler,
  bookingSessionHandler,
  bookingTimerHandler,
  getBookingHandler,
  getBookingQrHandler,
  previewBookingHandler,
  submitBookingHandler,
  verifyBookingHandler
} from "./booking.controller";

export const bookingRouter = Router();

bookingRouter.get("/session", authenticate, validate(bookingSessionSchema), bookingSessionHandler);
bookingRouter.get("/timer", authenticate, validate(bookingTimerSchema), bookingTimerHandler);
bookingRouter.post("/submit", authenticate, validate(bookingSubmitSchema), submitBookingHandler);
bookingRouter.post("/verify-preview", authenticate, requireRole(["AGENT", "ADMIN"]), validate(bookingVerifySchema), previewBookingHandler);
bookingRouter.post("/verify-allow", authenticate, requireRole(["AGENT", "ADMIN"]), validate(bookingVerifySchema), allowBookingHandler);
bookingRouter.post("/verify", authenticate, requireRole(["AGENT", "ADMIN"]), validate(bookingVerifySchema), verifyBookingHandler);
bookingRouter.get("/:id", authenticate, validate(bookingIdSchema), getBookingHandler);
bookingRouter.get("/:id/qr", authenticate, validate(bookingIdSchema), getBookingQrHandler);
