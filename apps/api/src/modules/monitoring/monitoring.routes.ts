import { Router } from "express";
import { validate } from "../../middleware/validate";
import { frontendErrorHandler } from "./monitoring.controller";
import { frontendErrorSchema } from "./monitoring.schemas";

export const monitoringRouter = Router();

monitoringRouter.post("/frontend-error", validate(frontendErrorSchema), frontendErrorHandler);
