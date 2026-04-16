import { randomUUID } from "node:crypto";
import path from "node:path";
import multer from "multer";
import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import { env } from "../../config/env";
import { bannerUploadDir, bannerPublicPath } from "../../config/uploads";
import { HttpError } from "../../utils/errors";

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, bannerUploadDir);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname || "").toLowerCase() || ".png";
    callback(null, `${Date.now()}-${randomUUID()}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: env.MAX_BANNER_UPLOAD_MB * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) {
      callback(new HttpError(400, "Only image uploads are allowed", "INVALID_UPLOAD"));
      return;
    }
    callback(null, true);
  }
});

export const uploadsRouter = Router();

uploadsRouter.post(
  "/banner",
  authenticate,
  requireRole(["AGENT", "ADMIN"]),
  upload.single("banner"),
  (req, res) => {
    if (!req.file) {
      throw new HttpError(400, "Banner file is required", "BANNER_REQUIRED");
    }

    res.status(201).json({
      status: "UPLOADED",
      url: bannerPublicPath(req.file.filename)
    });
  }
);
