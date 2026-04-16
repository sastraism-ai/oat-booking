import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { analyticsSchema } from "./analytics.schemas";
import { analyticsHandler } from "./analytics.controller";

export const analyticsRouter = Router();

analyticsRouter.get(
  "/",
  authenticate,
  requireRole(["AGENT", "ADMIN"]),
  validate(analyticsSchema),
  analyticsHandler
);
