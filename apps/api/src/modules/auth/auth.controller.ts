import { Request, Response } from "express";
import { env } from "../../config/env";
import {
  createSession,
  getExistingBookingByRegistration,
  getOrCreateUser,
  getUserById,
  refreshSession,
  revokeSession
} from "./auth.service";

const buildUserPayload = async (userId: string, role: string) => {
  const user = await getUserById(userId);
  if (!user) return null;

  return {
    id: user.id,
    role,
    registrationNumber: user.registrationNumber,
    attendeeName: user.attendeeName,
    branch: user.branch,
    department: user.department,
    year: user.year
  };
};

export const createUserSessionHandler = async (req: Request, res: Response) => {
  const { registrationNumber } = req.body;
  const existingBooking = await getExistingBookingByRegistration(registrationNumber);
  const user = existingBooking?.user ?? (await getOrCreateUser(registrationNumber));
  const { token, session } = await createSession(user.id, "USER");

  res.cookie(env.SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: env.SESSION_COOKIE_SAME_SITE,
    secure: env.SESSION_COOKIE_SECURE,
    maxAge: env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  });

  res.json({
    status: existingBooking ? "BOOKING_RECOVERED" : "SESSION_CREATED",
    user: await buildUserPayload(user.id, session.role),
    booking: existingBooking
      ? {
          id: existingBooking.id,
          eventId: existingBooking.eventId,
          eventTitle: existingBooking.event.title
        }
      : null
  });
};

export const meHandler = async (req: Request, res: Response) => {
  if (!req.user) {
    return res.json({ user: null });
  }

  res.json({
    user: await buildUserPayload(req.user.id, req.user.role)
  });
};

export const logoutHandler = async (req: Request, res: Response) => {
  const sessionToken = req.cookies?.[env.SESSION_COOKIE_NAME];
  if (sessionToken) {
    await revokeSession(sessionToken);
  }
  res.clearCookie(env.SESSION_COOKIE_NAME);
  res.json({ status: "LOGGED_OUT" });
};

export const refreshHandler = async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: "Unauthorized", code: "UNAUTHORIZED" });
  }

  const { token, session } = await refreshSession(req.user.sessionId);
  res.cookie(env.SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: env.SESSION_COOKIE_SAME_SITE,
    secure: env.SESSION_COOKIE_SECURE,
    maxAge: env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  });

  res.json({
    status: "REFRESHED",
    user: await buildUserPayload(req.user.id, req.user.role),
    expiresAt: session.expiresAt?.toISOString() ?? null
  });
};
