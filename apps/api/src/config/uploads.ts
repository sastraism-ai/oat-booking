import { mkdirSync } from "node:fs";
import path from "node:path";
import { env } from "./env";

export const uploadRoot = path.resolve(process.cwd(), env.UPLOAD_DIR);
export const bannerUploadDir = path.join(uploadRoot, "banners");

mkdirSync(bannerUploadDir, { recursive: true });

export const bannerPublicPath = (fileName: string) => `/uploads/banners/${fileName}`;
