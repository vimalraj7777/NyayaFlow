import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import path from "node:path";
import { repo } from "../data/repo.js";
import { config } from "../config.js";
import { HttpError } from "../middleware/error.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req: Express.Request, _file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
      cb(null, config.storageProvider === "local" ? config.storageDir : ".");
    },
    filename: (_req: Express.Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
      const ext = path.extname(file.originalname).slice(0, 12);
      cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
    },
  }),
  limits: { fileSize: config.maxUploadBytes },
});

router.get("/", ah(async (req, res) => {
  const caseId = typeof req.query.caseId === "string" ? req.query.caseId : undefined;
  res.json(await repo.listDocuments(caseId));
}));

router.get("/:id", ah(async (req, res) => {
  const docs = await repo.listDocuments();
  const found = docs.find((d) => d.id === req.params.id);
  if (!found) throw new HttpError(404, "Document not found");
  res.json(found);
}));

const metaSchema = z.object({
  caseId: z.string().min(1),
  title: z.string().min(2).max(200),
  kind: z.string().min(2).max(50),
});

router.post("/upload", upload.single("file"), ah(async (req, res) => {
  const file = (req as Express.Request & { file?: Express.Multer.File }).file;
  if (!file) throw new HttpError(400, "No file uploaded");
  const meta = metaSchema.safeParse(req.body);
  if (!meta.success) throw new HttpError(400, "caseId, title and kind are required");

  const url = config.storageProvider === "local"
    ? `/uploads/${path.basename(file.path)}`
    : `storage://${file.originalname}`;

  const record = await repo.uploadDocument({
    caseId: meta.data.caseId,
    title: meta.data.title,
    kind: meta.data.kind,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    uploadedBy: req.user?.name ?? "unknown",
    url,
  });
  await repo.recordAudit({
    actorId: req.user?.sub,
    actor: req.user?.name ?? "system",
    action: "DOCUMENT_UPLOADED",
    resource: `document/${record.id}`,
    ip: req.ip ?? undefined,
    severity: "INFO",
    status: "SUCCESS",
  });
  res.status(201).json(record);
}));

router.delete("/:id", ah(async (req, res) => {
  const ok = await repo.deleteDocument(String(req.params.id));
  if (!ok) throw new HttpError(404, "Document not found");
  res.json({ success: true });
}));

export default router;
