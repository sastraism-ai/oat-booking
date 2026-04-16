import { prisma } from "../../config/prisma";
import { sanitizeString } from "../../utils/sanitize";

const normalizeAgentRegistration = (username: string) =>
  `AGENT-${sanitizeString(username).replace(/\s+/g, "-").toUpperCase()}`;

export const getOrCreateAgentUser = async (username: string) => {
  const registrationNumber = normalizeAgentRegistration(username);
  const attendeeName = sanitizeString(username);

  const existing = await prisma.user.findUnique({
    where: { registrationNumber }
  });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: { attendeeName }
    });
  }

  return prisma.user.create({
    data: {
      registrationNumber,
      attendeeName
    }
  });
};
