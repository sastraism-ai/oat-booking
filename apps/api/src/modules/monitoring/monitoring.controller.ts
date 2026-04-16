import { Request, Response } from "express";
import { logger } from "../../config/logger";

export const frontendErrorHandler = async (req: Request, res: Response) => {
  logger.error(
    {
      requestId: req.requestId,
      frontend: req.body,
      ip: req.ip
    },
    "Frontend client error"
  );

  res.status(202).json({ status: "RECORDED" });
};
