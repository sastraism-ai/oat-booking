import { Request, Response } from "express";
import { HttpError } from "../../utils/errors";
import { getEventAnalytics } from "./analytics.service";

export const analyticsHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  const { eventId } = req.query as { eventId: string };
  const analytics = await getEventAnalytics(eventId);
  res.json(analytics);
};
