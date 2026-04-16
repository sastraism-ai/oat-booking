import { Request, Response } from "express";
import { joinQueue, getQueueStatus, leaveQueue } from "./queue.service";
import { HttpError } from "../../utils/errors";

export const joinQueueHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { eventId } = req.body;
  const result = await joinQueue(req.user.id, eventId, req.user.sessionId);
  res.json({ status: "QUEUED", token: result.token });
};

export const queueStatusHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { eventId } = req.query as { eventId: string };
  const status = await getQueueStatus(req.user.id, eventId);
  res.json(status);
};

export const leaveQueueHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { eventId } = req.body;
  const result = await leaveQueue(req.user.id, eventId);
  res.json(result);
};
