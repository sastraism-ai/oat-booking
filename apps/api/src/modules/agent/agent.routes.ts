import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { agentLoginHandler, agentLogoutHandler } from "./agent.controller";
import { agentLoginSchema } from "./agent.schemas";

export const agentRouter = Router();

agentRouter.post("/login", validate(agentLoginSchema), agentLoginHandler);
agentRouter.post("/logout", authenticate, requireRole(["AGENT", "ADMIN"]), agentLogoutHandler);
