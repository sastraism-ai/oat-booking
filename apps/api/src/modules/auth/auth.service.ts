import type { Role } from "@oat/shared";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { generateToken, hashToken } from "../../utils/crypto";
import { HttpError } from "../../utils/errors";
import { sanitizeString } from "../../utils/sanitize";
import { addSeconds, now } from "../../utils/time";

export const normalizeRegistrationNumber = (value: string) =>
  sanitizeString(value).replace(/\D/g, "");

export const getUserById = async (userId: string) => {
  return prisma.user.findUnique({ where: { id: userId } });
};

export const getOrCreateUser = async (registrationNumber: string) => {
  const normalized = normalizeRegistrationNumber(registrationNumber);
  const existing = await prisma.user.findUnique({
    where: { registrationNumber: normalized }
  });
  if (existing) return existing;

  return prisma.user.create({
    data: {
      registrationNumber: normalized
    }
  });
};

export const assertRegistrationCanBook = async (registrationNumber: string) => {
  const normalized = normalizeRegistrationNumber(registrationNumber);
  const existingBooking = await prisma.booking.findFirst({
    where: { registrationNumber: normalized }
  });

  if (existingBooking) {
    throw new HttpError(
      409,
      "This registration number has already secured a pass.",
      "REGISTRATION_ALREADY_BOOKED"
    );
  }
};

export const getExistingBookingByRegistration = async (registrationNumber: string) => {
  const normalized = normalizeRegistrationNumber(registrationNumber);

  return prisma.booking.findFirst({
    where: { registrationNumber: normalized },
    include: {
      user: true,
      event: true
    }
  });
};

export const createSession = async (userId: string, role: Role) => {
  const token = generateToken(32);
  const tokenHash = hashToken(token);
  const expiresAt = addSeconds(now(), env.SESSION_TTL_DAYS * 24 * 60 * 60);

  await prisma.authSession.updateMany({
    where: { userId, role, revokedAt: null },
    data: { revokedAt: now() }
  });

  const session = await prisma.authSession.create({
    data: {
      tokenHash,
      userId,
      role,
      expiresAt
    }
  });

  return { token, session };
};

export const revokeSession = async (token: string) => {
  const tokenHash = hashToken(token);
  await prisma.authSession.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: now() }
  });
};

export const refreshSession = async (sessionId: string) => {
  const token = generateToken(32);
  const tokenHash = hashToken(token);
  const expiresAt = addSeconds(now(), env.SESSION_TTL_DAYS * 24 * 60 * 60);

  const session = await prisma.authSession.update({
    where: { id: sessionId },
    data: { tokenHash, expiresAt }
  });

  return { token, session };
};
