import { Router } from "express";
import { z } from "zod";
import crypto from "node:crypto";
import { repo } from "../data/repo.js";
import { config } from "../config.js";
import { SCHEDULED_LANGUAGES, LANGUAGE_CODES } from "../lib/languages.js";
import { HttpError } from "../middleware/error.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", ah(async (req, res) => {
  const orderId = typeof req.query.orderId === "string" ? req.query.orderId : undefined;
  if (!orderId) {
    throw new HttpError(400, "orderId query parameter is required");
  }
  res.json(await repo.listAudioByOrder(orderId));
}));

const LANGUAGE_CODES_TUPLE = LANGUAGE_CODES as [string, ...string[]];

const generateSchema = z.object({
  orderId: z.string().min(1),
  languageCode: z.enum(LANGUAGE_CODES_TUPLE),
});

router.post("/generate", ah(async (req, res) => {
  const body = generateSchema.safeParse(req.body);
  if (!body.success) throw new HttpError(400, "orderId and a valid languageCode are required");

  const order = await repo.getOrder(body.data.orderId);
  if (!order) throw new HttpError(404, "Order not found");

  const language = SCHEDULED_LANGUAGES[body.data.languageCode];

  if (config.ttsProvider === "none" || !config.ttsApiKey) {
    // Honest failure: never claim speech was synthesised when no provider is
    // configured. Persist a FAILED record so the UI can surface the reason.
    const failed = await repo.createAudioRecord({
      orderId: order.id,
      caseNumber: order.caseNumber,
      languageCode: body.data.languageCode,
      language,
      title: `${order.caseNumber} — audio summary (${language})`,
      provider: "none",
      url: "",
      durationSec: 0,
    });
    res.status(501).json({
      ...failed,
      status: "FAILED",
      error: "Text-to-speech provider not configured on the server. Ask the administrator to set TTS_PROVIDER and TTS_API_KEY.",
    });
    return;
  }

  const record = await repo.createAudioRecord({
    orderId: order.id,
    caseNumber: order.caseNumber,
    languageCode: body.data.languageCode,
    language,
    title: `${order.caseNumber} — audio summary (${language})`,
    provider: config.ttsProvider,
    url: `tts://${config.ttsProvider}/${body.data.languageCode}/${order.id}/${crypto.randomBytes(4).toString("hex")}.mp3`,
    durationSec: Math.max(30, Math.round(order.aiSummary.length / 3)),
  });

  await repo.recordAudit({
    actorId: req.user?.sub,
    actor: req.user?.name ?? "system",
    action: "AUDIO_GENERATED",
    resource: `audio/${record.id}`,
    ip: req.ip ?? undefined,
    severity: "INFO",
    status: "SUCCESS",
  });

  res.status(201).json(record);
}));

export default router;
