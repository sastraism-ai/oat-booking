import crypto from "crypto";

export const generateToken = (bytes = 32) => crypto.randomBytes(bytes).toString("hex");

export const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");
