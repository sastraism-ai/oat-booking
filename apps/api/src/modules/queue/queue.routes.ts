import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { joinQueueHandler, leaveQueueHandler, queueStatusHandler } from "./queue.controller";
import { joinQueueSchema, leaveQueueSchema, queueStatusSchema } from "./queue.schemas";

export const queueRouter = Router();

queueRouter.post("/join", authenticate, requireRole(["USER"]), validate(joinQueueSchema), joinQueueHandler);
queueRouter.get("/status", authenticate, requireRole(["USER"]), validate(queueStatusSchema), queueStatusHandler);
queueRouter.post("/leave", authenticate, requireRole(["USER"]), validate(leaveQueueSchema), leaveQueueHandler);
