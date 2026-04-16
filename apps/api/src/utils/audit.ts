import { prisma } from "../config/prisma";

export const logAudit = async (params: {
  action: string;
  entity: string;
  entityId?: string | null;
  actorId?: string | null;
  meta?: Record<string, any>;
}) => {
  await prisma.auditLog.create({
    data: {
      action: params.action,
      entity: params.entity,
      entityId: params.entityId ?? null,
      actorId: params.actorId ?? null,
      meta: params.meta ?? undefined
    }
  });
};
