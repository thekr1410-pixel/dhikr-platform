import { Router } from "express";
import multer from "multer";
import { createEvidence, createTaskEvidence } from "./db";
import { storagePut } from "./storage";
import { verifySession } from "./_core/context";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB per file
});

function getEvidenceType(mimeType: string, fileName: string): "صورة" | "PDF" | "Word" | "أخرى" {
  if (mimeType.startsWith("image/")) return "صورة";
  if (mimeType === "application/pdf" || fileName.endsWith(".pdf")) return "PDF";
  if (
    mimeType.includes("word") ||
    fileName.endsWith(".doc") ||
    fileName.endsWith(".docx")
  )
    return "Word";
  return "أخرى";
}

export function registerUploadRoutes(app: Router | any) {
  // Upload evidence for a recommendation
  app.post(
    "/api/upload/evidence/:recommendationId",
    upload.array("files", 20),
    async (req: any, res: any) => {
      try {
        // Verify session
        const user = await verifySession(req);
        if (!user) {
          return res.status(401).json({ error: "Unauthorized" });
        }

        const recommendationId = parseInt(req.params.recommendationId);
        if (isNaN(recommendationId)) {
          return res.status(400).json({ error: "Invalid recommendationId" });
        }

        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
          return res.status(400).json({ error: "No files uploaded" });
        }

        const results = [];
        for (const file of files) {
          const fileKey = `evidences/${recommendationId}/${Date.now()}-${file.originalname}`;
          const { key, url } = await storagePut(fileKey, file.buffer, file.mimetype);
          await createEvidence({
            recommendationId,
            type: getEvidenceType(file.mimetype, file.originalname),
            name: file.originalname,
            url,
            fileKey: key,
          });
          results.push({ name: file.originalname, url });
        }

        return res.json({ success: true, count: results.length, files: results });
      } catch (err: any) {
        console.error("[Upload] Evidence error:", err);
        return res.status(500).json({ error: err.message || "Upload failed" });
      }
    }
  );

  // Upload evidence for a task
  app.post(
    "/api/upload/task-evidence/:taskId",
    upload.array("files", 20),
    async (req: any, res: any) => {
      try {
        const user = await verifySession(req);
        if (!user) {
          return res.status(401).json({ error: "Unauthorized" });
        }

        const taskId = parseInt(req.params.taskId);
        if (isNaN(taskId)) {
          return res.status(400).json({ error: "Invalid taskId" });
        }

        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
          return res.status(400).json({ error: "No files uploaded" });
        }

        const results = [];
        for (const file of files) {
          const fileKey = `task-evidences/${taskId}/${Date.now()}-${file.originalname}`;
          const { key, url } = await storagePut(fileKey, file.buffer, file.mimetype);
          await createTaskEvidence({
            taskId,
            type: getEvidenceType(file.mimetype, file.originalname),
            name: file.originalname,
            url,
            fileKey: key,
          });
          results.push({ name: file.originalname, url });
        }

        return res.json({ success: true, count: results.length, files: results });
      } catch (err: any) {
        console.error("[Upload] Task evidence error:", err);
        return res.status(500).json({ error: err.message || "Upload failed" });
      }
    }
  );
}
