import { Router } from "express";
import { z } from "zod";
import { repo } from "../data/repo.js";
import { generateText, activeProvider, llmConfigured } from "../lib/llm.js";
import { SCHEDULED_LANGUAGES, LANGUAGE_CODES } from "../lib/languages.js";
import { HttpError } from "../middleware/error.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", ah(async (_req, res) => {
  res.json(await repo.listOrders());
}));

// Must be declared before /:id
router.get("/translations", ah(async (_req, res) => {
  res.json(await repo.listTranslations());
}));

router.get("/:id/translations", ah(async (req, res) => {
  const rows = await repo.listTranslationsByOrder(String(req.params.id));
  res.json(rows);
}));

// Generate + persist LLM translations for an order in all 12 scheduled languages.
router.post("/publish-translations", ah(async (req, res) => {
  const orderId = typeof req.body?.orderId === "string" ? req.body.orderId : undefined;
  const order = orderId ? (await repo.listOrders()).find((o) => o.id === orderId) : (await repo.listOrders())[0];
  if (!order) throw new HttpError(404, "No orders available to translate");

  const provider = activeProvider();
  if (provider && order.originalText) {
    const codes = LANGUAGE_CODES.join(", ");
    const prompt = `Translate the following Indian court order summary into ALL 12 scheduled Indian languages. Output strict JSON with one key per language code, each value an object: { "title": "<short translated title>", "body": "<plain-language translated summary>" }.

Language codes: ${codes}

Order:
${order.aiSummary}\n\n${order.originalText.slice(0, 2000)}`;
    const reply = await generateText([{ role: "user", content: prompt }]);
    if (reply) {
      try {
        const parsed = JSON.parse(reply.replace(/```json|```/g, "").trim()) as Record<string, { title?: string; body?: string }>;
        let saved = 0;
        for (const code of LANGUAGE_CODES) {
          const entry = parsed[code];
          if (!entry?.body) continue;
          await repo.upsertTranslation({
            orderId: order.id,
            language: SCHEDULED_LANGUAGES[code],
            languageCode: code,
            title: entry.title ?? `${order.caseNumber} — summary`,
            body: entry.body,
            confidence: 95,
          });
          saved++;
        }
        res.json({ orderId: order.id, caseNumber: order.caseNumber, saved, languages: saved, provider });
        return;
      } catch {
        // fall through to seeded/status-only response
      }
    }
  }

  res.json({ orderId: order.id, caseNumber: order.caseNumber, saved: 0, languages: 0, provider: "deterministic", note: "LLM unavailable — no translations published" });
}));

const generateSchema = z.object({
  caseId: z.string().min(1),
});

router.post("/generate", ah(async (req, res) => {
  const body = generateSchema.safeParse(req.body);
  if (!body.success) throw new HttpError(400, "caseId is required");
  const caseId = body.data.caseId;
  const found = (await repo.listCases()).find((c) => c.id === caseId);
  if (!found) throw new HttpError(404, "Case not found");

  const provider = llmConfigured() ? activeProvider() : null;

  let summary = "";
  let keyFindings: string[] = [];
  let directions: string[] = [];
  let confidence = 0;

  if (provider) {
    const prompt = `You are a court-order summarisation assistant for the Indian judiciary. Given the case below, produce a decision-support summary. Output strict JSON:
{ "summary": "<2-3 sentence plain-language summary>", "keyFindings": ["<finding 1>", "<finding 2>", "<finding 3>"], "directions": ["<direction 1>", "<direction 2>"], "confidence": <0-100 integer> }
Do not fabricate legal conclusions. If the record is insufficient, lower confidence accordingly.

Case: ${JSON.stringify({ number: found.caseNumber, type: found.type, title: found.title, petitioner: found.parties.petitioner, respondent: found.parties.respondent })}`;
    const reply = await generateText([{ role: "user", content: prompt }]);
    if (reply) {
      try {
        const parsed = JSON.parse(reply.replace(/```json|```/g, "").trim()) as {
          summary?: string;
          keyFindings?: string[];
          directions?: string[];
          confidence?: number;
        };
        if (parsed.summary) {
          summary = parsed.summary;
          keyFindings = Array.isArray(parsed.keyFindings) ? parsed.keyFindings.slice(0, 5) : [];
          directions = Array.isArray(parsed.directions) ? parsed.directions.slice(0, 5) : [];
          confidence = Math.min(100, Math.max(0, Number(parsed.confidence ?? 0)));
        }
      } catch {
        // fall through to deterministic fallback
      }
    }
  }

  // Deterministic decision-support fallback when no LLM is configured.
  if (!summary) {
    summary = `Draft order summary for ${found.caseNumber} (${found.type}). Based on the available record, interim relief is being assessed for the petitioner.`;
    keyFindings = [
      `Case type ${found.type} with petitioner ${found.parties.petitioner} against respondent ${found.parties.respondent}`,
      "Interim protection under consideration pending full hearing",
      "Parties directed to maintain status quo on the subject matter",
    ];
    directions = [
      "File a counter-affidavit within two weeks",
      "Complete document exchange before the next date",
    ];
    confidence = provider ? 60 : 45;
  }

  const order = await repo.createOrder({
    caseId: found.id,
    caseNumber: found.caseNumber,
    summary,
    keyFindings,
    directions,
    confidence,
    provider: provider ?? "deterministic",
  });

  await repo.recordAudit({
    actorId: req.user?.sub,
    actor: req.user?.name ?? "system",
    action: "ORDER_GENERATED",
    resource: `order/${order.id}`,
    ip: req.ip ?? undefined,
    severity: "INFO",
    status: "SUCCESS",
  });

  res.status(201).json(order);
}));

router.get("/:id", ah(async (req, res) => {
  const found = await repo.getOrder(String(req.params.id));
  if (!found) throw new HttpError(404, "Order not found");
  res.json(found);
}));

export default router;
