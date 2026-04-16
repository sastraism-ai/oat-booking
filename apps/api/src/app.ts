import "express-async-errors";
import { randomUUID } from "node:crypto";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { authRouter } from "./modules/auth/auth.routes";
import { agentRouter } from "./modules/agent/agent.routes";
import { queueRouter } from "./modules/queue/queue.routes";
import { bookingRouter } from "./modules/booking/booking.routes";
import { agentEventsRouter, publicEventsRouter } from "./modules/events/events.routes";
import { analyticsRouter } from "./modules/analytics/analytics.routes";
import { logger } from "./config/logger";
import { monitoringRouter } from "./modules/monitoring/monitoring.routes";
import { uploadsRouter } from "./modules/uploads/uploads.routes";
import { uploadRoot } from "./config/uploads";
import { auditRouter } from "./modules/audit/audit.routes";

export const app = express();

app.disable("x-powered-by");
if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);

const allowedOrigins = env.CORS_ORIGIN.split(",").map((item) => item.trim()).filter(Boolean);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      if (env.NODE_ENV !== "production" && /^https?:\/\/localhost:\d+$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
  })
);

app.use((req, res, next) => {
  const requestId = req.header("x-request-id") || randomUUID();
  req.requestId = requestId;
  res.setHeader("x-request-id", requestId);
  next();
});

app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(
  pinoHttp({
    logger: logger as any,
    genReqId: (req, res) => (req.requestId ?? res.getHeader("x-request-id")?.toString() ?? randomUUID())
  })
);
app.use("/uploads", express.static(uploadRoot, { maxAge: env.NODE_ENV === "production" ? "1d" : 0 }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/monitoring", monitoringRouter);
app.use("/api/auth", authRouter);
app.use("/api/agent", agentRouter);
app.use("/api/queue", queueRouter);
app.use("/api/booking", bookingRouter);
app.use("/api/events", publicEventsRouter);
app.use("/api/agent/events", agentEventsRouter);
app.use("/api/agent/analytics", analyticsRouter);
app.use("/api/agent/audit-logs", auditRouter);
app.use("/api/agent/uploads", uploadsRouter);

app.use(errorHandler);
