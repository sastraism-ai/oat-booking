import { Request, Response } from "express";
import { env } from "../../config/env";
import { HttpError } from "../../utils/errors";
import { createSession, revokeSession } from "../auth/auth.service";
import { getOrCreateAgentUser } from "./agent.service";

export const agentLoginHandler = async (req: Request, res: Response) => {
  const { username, secretCode } = req.body;
  if (secretCode !== env.AGENT_SECRET_CODE) {
    throw new HttpError(401, "Invalid access key", "INVALID_SECRET");
  }

  const user = await getOrCreateAgentUser(username);
  const { token, session } = await createSession(user.id, "AGENT");

  res.cookie(env.SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: env.SESSION_COOKIE_SAME_SITE,
    secure: env.SESSION_COOKIE_SECURE,
    maxAge: env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  });

  res.json({
    status: "AGENT_LOGGED_IN",
    user: {
      id: user.id,
      role: session.role,
      registrationNumber: user.registrationNumber,
      attendeeName: user.attendeeName
    }
  });
};

export const agentLogoutHandler = async (req: Request, res: Response) => {
  const sessionToken = req.cookies?.[env.SESSION_COOKIE_NAME];
  if (sessionToken) {
    await revokeSession(sessionToken);
  }
  res.clearCookie(env.SESSION_COOKIE_NAME);
  res.json({ status: "LOGGED_OUT" });
};
