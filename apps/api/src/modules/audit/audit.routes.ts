import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { auditLogsHandler } from "./audit.controller";
import { auditLogQuerySchema } from "./audit.schemas";

export const auditRouter = Router();

auditRouter.get(
  "/",
  authenticate,
  requireRole(["AGENT", "ADMIN"]),
  validate(auditLogQuerySchema),
  auditLogsHandler
);
