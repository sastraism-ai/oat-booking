import { Request, Response, NextFunction } from "express";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { hashToken } from "../utils/crypto";
import { HttpError } from "../utils/errors";
import type { Role } from "@oat/shared";

export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
  const sessionToken = req.cookies?.[env.SESSION_COOKIE_NAME];
  if (!sessionToken) {
    return next(new HttpError(401, "Unauthorized", "UNAUTHORIZED"));
  }

  const tokenHash = hashToken(sessionToken);
  const session = await prisma.authSession.findUnique({
    where: { tokenHash },
    include: { user: true }
  });

  if (!session || session.revokedAt) {
    return next(new HttpError(401, "Session invalid", "SESSION_INVALID"));
  }

  const now = new Date();
  if (session.expiresAt && session.expiresAt < now) {
    await prisma.authSession.update({
      where: { id: session.id },
      data: { revokedAt: now }
    });
    return next(new HttpError(401, "Session expired", "SESSION_EXPIRED"));
  }

  if (session.forceLogoutAt && session.forceLogoutAt < now) {
    await prisma.authSession.update({
      where: { id: session.id },
      data: { revokedAt: now }
    });
    return next(new HttpError(401, "Booking window expired", "BOOKING_WINDOW_EXPIRED"));
  }

  req.user = {
    id: session.userId,
    role: session.role as Role,
    sessionId: session.id
  };

  return next();
};

export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  const sessionToken = req.cookies?.[env.SESSION_COOKIE_NAME];
  if (!sessionToken) {
    return next();
  }

  const tokenHash = hashToken(sessionToken);
  const session = await prisma.authSession.findUnique({
    where: { tokenHash },
    include: { user: true }
  });

  if (!session || session.revokedAt) {
    return next();
  }

  const now = new Date();
  if (session.expiresAt && session.expiresAt < now) {
    await prisma.authSession.update({
      where: { id: session.id },
      data: { revokedAt: now }
    });
    return next();
  }

  if (session.forceLogoutAt && session.forceLogoutAt < now) {
    await prisma.authSession.update({
      where: { id: session.id },
      data: { revokedAt: now }
    });
    return next();
  }

  req.user = {
    id: session.userId,
    role: session.role as Role,
    sessionId: session.id
  };

  return next();
};

export const requireRole = (roles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new HttpError(401, "Unauthorized", "UNAUTHORIZED"));
    }

    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, "Forbidden", "FORBIDDEN"));
    }

    return next();
  };
};
