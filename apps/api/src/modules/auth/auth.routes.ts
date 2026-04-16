import { Router } from "express";
import { authenticate, optionalAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import {
  createUserSessionHandler,
  logoutHandler,
  meHandler,
  refreshHandler
} from "./auth.controller";
import { createSessionSchema } from "./auth.schemas";

export const authRouter = Router();

authRouter.post("/session", validate(createSessionSchema), createUserSessionHandler);
authRouter.get("/me", optionalAuth, meHandler);
authRouter.post("/logout", authenticate, logoutHandler);
authRouter.post("/refresh", authenticate, refreshHandler);
