import type { AuditLogEntry } from "@oat/shared";
import { prisma } from "../../config/prisma";

const normalizeMeta = (meta: unknown) => {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return null;
  return meta as Record<string, unknown>;
};

export const listAuditLogs = async (eventId?: string, limit = 12): Promise<AuditLogEntry[]> => {
  const rows = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: Math.min(limit * 5, 250)
  });

  return rows
    .filter((row) => {
      if (!eventId) return true;
      if (row.entity === "Event" && row.entityId === eventId) return true;
      const meta = normalizeMeta(row.meta);
      return meta?.eventId === eventId;
    })
    .slice(0, limit)
    .map((row) => ({
      id: row.id,
      actorId: row.actorId ?? null,
      action: row.action,
      entity: row.entity,
      entityId: row.entityId ?? null,
      meta: normalizeMeta(row.meta),
      createdAt: row.createdAt.toISOString()
    }));
};
