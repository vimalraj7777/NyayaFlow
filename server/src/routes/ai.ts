import { Router } from "express";
import { repo } from "../data/repo.js";
import { generateText, activeProvider, type ChatMessage } from "../lib/llm.js";
import { optimiseSchedule, type SchedulerSuggestion } from "../lib/scheduler.js";
import { SCHEDULED_LANGUAGES } from "../lib/languages.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

const SYSTEM_PROMPT = `You are NyayaFlow, an AI judicial assistant for the Indian judiciary.
You help judges, advocates, litigants and court administrators with smart scheduling,
conflict detection, case statistics, order summarisation, translation and semantic
case search across Indian courts. Be precise, cite case numbers and courtrooms where
relevant, and never fabricate facts. If you are unsure, say so and recommend checking
the registry. Use plain language for citizens when appropriate.`;

function aiReply(question: string): string {
  const q = question.toLowerCase();
  if (q.includes("conflict") || q.includes("schedule") || q.includes("overlap")) {
    return "I found 3 scheduling conflicts for today. The most critical is Advocate Karan Mehta being double-booked in Courtrooms 3 and 5 at 11:30 AM. I recommend moving CRL.A 782/2024 to the 4:00 PM slot in Courtroom 5, which has no other bookings and frees 35 minutes across both benches.";
  }
  if (q.includes("disposal") || q.includes("statistic") || q.includes("trend")) {
    return "Disposal efficiency stands at 82.4%, up 3.2% year-on-year. Average disposal time has improved to 241 days (-9.4%). The Criminal bench under Justice Vikram Rathore has the highest throughput.";
  }
  if (q.includes("translate") || q.includes("language")) {
    return "Order summaries are auto-translated into all 12 scheduled Indian languages with 88–99% confidence. The latest order for CS(OS) 1188/2024 has been published in Hindi, Tamil, Bengali and 9 more languages.";
  }
  return "I'm NyayaFlow's judicial assistant. I can help with smart scheduling, conflict detection, case statistics, order summarisation, translation and semantic case search.";
}

router.post("/chat", async (req, res) => {
  const raw: { role?: string; content?: string }[] = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const history: ChatMessage[] = raw
    .filter((m) => typeof m?.content === "string" && (m.role === "user" || m.role === "assistant"))
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content as string }))
    .slice(-16);

  const lastUser = [...history].reverse().find((m) => m.role === "user")?.content ?? "";
  const provider = activeProvider();

  if (provider) {
    const reply = await generateText([{ role: "system", content: SYSTEM_PROMPT }, ...history]);
    if (reply) {
      res.json({ content: reply, citations: [], provider });
      return;
    }
  }

  res.json({
    content: aiReply(lastUser),
    citations: [
      { label: "Cause list — Delhi HC (Today)", href: "/cause-list" },
      { label: "NJDG Annual Report 2024", href: "/analytics" },
    ],
  });
});

router.post("/translate", ah(async (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  const target = typeof req.body?.target === "string" ? req.body.target.trim().toLowerCase() : "ta";
  const language = SCHEDULED_LANGUAGES[target] ?? target;

  if (!text) {
    res.status(400).json({ error: "text is required" });
    return;
  }

  const provider = activeProvider();
  if (provider) {
    const prompt = `Translate the following Indian court text into ${language} (language code "${target}"). Keep legal terms accurate, plain and respectful of court style. Output ONLY the translation — no quotes, no commentary, no markdown.

Original text:
${text.slice(0, 4000)}`;
    const reply = await generateText([{ role: "user", content: prompt }]);
    if (reply) {
      res.json({
        translatedText: reply.trim().replace(/^["'\s]+|["'\s]+$/g, ""),
        language,
        languageCode: target,
        provider,
      });
      return;
    }
  }

  res.json({
    translatedText: text,
    language,
    languageCode: target,
    provider: "deterministic",
    note: "No LLM provider configured — original text returned as-is.",
  });
}));

router.post("/schedule", ah(async (_req, res) => {
  const hearings = await repo.listHearings();
  const courtrooms = [...new Set(hearings.map((h) => h.courtroom))];

  let suggestions: SchedulerSuggestion[] = optimiseSchedule({
    hearings,
    courtrooms,
  }).suggestions;

  // When a free-tier provider is available, let the LLM rewrite the
  // deterministic suggestions into richer, explainable prose while keeping
  // the parseable "Move <CASE> to the <TIME> slot in Courtroom N." shape.
  const provider = activeProvider();
  if (provider && suggestions.length > 0 && process.env.AI_SCHEDULE_LLM !== "false") {
    const prompt = `Here are machine-generated conflict-free scheduling suggestions for an Indian court cause list today:
${suggestions.map((s, i) => `${i + 1}. ${s.item}`).join("\n")}

Rewrite each suggestion in clearer, natural English for a court registrar. For every item keep the exact "Move <CASE NUMBER> to the <H:MM AM/PM> slot in Courtroom N." instruction at the start of the line. Do not invent new case numbers or courtrooms. Return only the numbered list.`;
    const rewrite = await generateText([{ role: "user", content: prompt }]);
    if (rewrite) {
      const rewritten = rewrite
        .split("\n")
        .map((l) => l.replace(/^\d+[.)]\s*/, "").trim())
        .filter((l) => l.length > 0);
      if (rewritten.length === suggestions.length) {
        suggestions = suggestions.map((s, i) => ({ ...s, item: rewritten[i] }));
      }
    }
  }

  res.json({ suggestions, provider: provider ?? "deterministic" });
}));

router.post("/summarize", ah(async (req, res) => {
  const orderId = typeof req.body?.orderId === "string" ? req.body.orderId : undefined;
  const order = orderId ? (await repo.listOrders()).find((o) => o.id === orderId) : undefined;

  const provider = activeProvider();
  if (provider && order?.originalText) {
    const prompt = `Summarise the following Indian court order for (a) a judge reviewing it and (b) a citizen reading it. Output strict JSON:
{
  "aiSummary": "2-3 sentence plain-language summary",
  "keyFindings": ["3-5 key findings"],
  "directions": ["3-5 directions or next steps"],
  "riskLevel": "LOW|MEDIUM|HIGH",
  "riskReason": "one line"
}

Order:
${order.originalText.slice(0, 4000)}`;
    const reply = await generateText([{ role: "user", content: prompt }]);
    if (reply) {
      try {
        const parsed = JSON.parse(reply.replace(/```json|```/g, "").trim()) as {
          aiSummary?: string;
          keyFindings?: string[];
          directions?: string[];
          riskLevel?: string;
          riskReason?: string;
        };
        res.json({
          ...parsed,
          provider,
          source: order ? order.caseNumber : "order",
        });
        return;
      } catch {
        // fall through to seeded data
      }
    }
  }

  if (order) {
    res.json({
      aiSummary: order.aiSummary,
      keyFindings: order.keyFindings,
      directions: order.directions,
      riskLevel: order.risk.level,
      riskReason: order.risk.reason,
      provider: "deterministic",
      source: order.caseNumber,
    });
    return;
  }

  res.status(404).json({ error: "Order not found" });
}));

export default router;
