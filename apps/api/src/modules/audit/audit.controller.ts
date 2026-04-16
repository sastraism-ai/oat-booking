import { Request, Response } from "express";
import { listAuditLogs } from "./audit.service";

export const auditLogsHandler = async (req: Request, res: Response) => {
  const { eventId, limit } = req.query as { eventId?: string; limit?: string };
  const logs = await listAuditLogs(eventId, limit ? Number(limit) : 12);
  res.json({ logs });
};
