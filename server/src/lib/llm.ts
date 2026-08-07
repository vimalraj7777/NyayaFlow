/**
 * Provider-agnostic LLM client.
 *
 * Supports, in order of preference:
 *   1. Google Gemini  (GEMINI_API_KEY)  — free tier, strong multilingual
 *   2. Groq           (GROQ_API_KEY)    — OpenAI-compatible, very fast
 *   3. OpenRouter     (OPENROUTER_API_KEY) — OpenAI-compatible aggregator
 *
 * If no key is configured, `generateText` returns null so callers can fall
 * back to their existing deterministic/mock logic.
 */

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

interface ProviderConfig {
  name: "gemini" | "groq" | "openrouter";
  apiKey: string;
  model: string;
}

const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-3.6-flash";
const GROQ_MODEL = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL ?? "meta-llama/llama-3.3-70b-instruct:free";

// In-memory response cache so repeated prompts (translations, summaries,
// scheduling rewrites) are served instantly instead of re-hitting the LLM.
// Tune with LLM_CACHE_TTL_MS (default 5 minutes) or disable with 0.
const CACHE_TTL_MS = Number(process.env.LLM_CACHE_TTL_MS ?? 5 * 60 * 1000);
const cache = new Map<string, { value: string; expiresAt: number }>();
const MAX_CACHE_ENTRIES = 200;

function llmCacheKey(messages: ChatMessage[]): string {
  const provider = resolveProviders()[0]?.name ?? "none";
  const joined = messages.map((m) => `${m.role}:${m.content}`).join("\n");
  return `${provider}|${joined.slice(0, 6000)}|${joined.length}`;
}

function llmCacheGet(key: string): string | undefined {
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value;
  if (hit) cache.delete(key);
  return undefined;
}

function llmCacheSet(key: string, value: string): void {
  if (CACHE_TTL_MS <= 0) return;
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function resolveProviders(): ProviderConfig[] {
  const out: ProviderConfig[] = [];
  if (process.env.GEMINI_API_KEY) {
    out.push({ name: "gemini", apiKey: process.env.GEMINI_API_KEY, model: GEMINI_MODEL });
  }
  if (process.env.GROQ_API_KEY) {
    out.push({ name: "groq", apiKey: process.env.GROQ_API_KEY, model: GROQ_MODEL });
  }
  if (process.env.OPENROUTER_API_KEY) {
    out.push({ name: "openrouter", apiKey: process.env.OPENROUTER_API_KEY, model: OPENROUTER_MODEL });
  }
  return out;
}

async function gemini(messages: ChatMessage[], cfg: ProviderConfig): Promise<string> {
  const system = messages.find((m) => m.role === "system")?.content ?? "";
  const history = messages.filter((m) => m.role !== "system");

  const body: Record<string, unknown> = {
    contents: history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${cfg.model}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Gemini ${res.status}: ${text.slice(0, 300)}`);
  }
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error("Gemini returned an empty response");
  return text;
}

async function openaiCompatible(messages: ChatMessage[], cfg: ProviderConfig, baseUrl: string): Promise<string> {
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({ model: cfg.model, messages }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${cfg.name} ${res.status}: ${text.slice(0, 300)}`);
  }
  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = json.choices?.[0]?.message?.content ?? "";
  if (!text) throw new Error(`${cfg.name} returned an empty response`);
  return text;
}

export async function generateText(messages: ChatMessage[]): Promise<string | null> {
  const providers = resolveProviders();
  if (providers.length === 0) return null;

  const key = llmCacheKey(messages);
  const cachedReply = llmCacheGet(key);
  if (cachedReply !== undefined) return cachedReply;

  for (const cfg of providers) {
    try {
      let reply: string | null = null;
      if (cfg.name === "gemini") reply = await gemini(messages, cfg);
      else if (cfg.name === "groq") reply = await openaiCompatible(messages, cfg, "https://api.groq.com/openai/v1");
      else reply = await openaiCompatible(messages, cfg, "https://openrouter.ai/api/v1");
      if (reply) {
        llmCacheSet(key, reply);
        return reply;
      }
    } catch (err) {
      console.warn(`[nyayaflow] LLM (${cfg.name}) failed:`, err instanceof Error ? err.message : String(err));
    }
  }
  return null;
}

export const llmConfigured = (): boolean => resolveProviders().length > 0;

export function activeProvider(): string | null {
  return resolveProviders()[0]?.name ?? null;
}
