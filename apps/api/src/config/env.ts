import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envBoolean = (defaultValue: boolean) =>
  z.preprocess((value) => {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      if (["true", "1", "yes", "on"].includes(normalized)) return true;
      if (["false", "0", "no", "off", ""].includes(normalized)) return false;
    }
    return value;
  }, z.boolean().default(defaultValue));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(5002),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  CORS_ORIGIN: z.string().min(1),
  SESSION_COOKIE_NAME: z.string().default("oat_session"),
  SESSION_TTL_DAYS: z.coerce.number().default(1),
  BOOKING_WINDOW_SECONDS: z.coerce.number().default(50),
  QUEUE_MAX_ACTIVE: z.coerce.number().default(100),
  QUEUE_WORKER_ENABLED: envBoolean(true),
  QUEUE_WORKER_INTERVAL_MS: z.coerce.number().default(1500),
  QUEUE_WORKER_LOCK_MS: z.coerce.number().default(2000),
  AGENT_SECRET_CODE: z.string().min(1),
  AGENT_ACCESS_USERNAME: z.string().default("operations"),
  LOG_LEVEL: z.string().default("info"),
  SERVICE_NAME: z.string().default("oat-api"),
  SESSION_COOKIE_SECURE: envBoolean(false),
  SESSION_COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
  UPLOAD_DIR: z.string().default("uploads"),
  MAX_BANNER_UPLOAD_MB: z.coerce.number().default(5)
});

export const env = envSchema.parse(process.env);
