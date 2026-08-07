import { Router } from "express";
import { repo, type SearchResult } from "../data/repo.js";
import { generateText, activeProvider } from "../lib/llm.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

// POST /api/search  { query, limit? }
router.post("/", ah(async (req, res) => {
  const query = typeof req.body?.query === "string" ? req.body.query.trim() : "";
  const limit = Math.min(Number(req.body?.limit) || 12, 20);

  if (!query) {
    res.status(400).json({ error: "query is required" });
    return;
  }

  let results: SearchResult[] = await repo.search(query, limit);
  let provider: string | null = activeProvider();

  // Optional LLM re-ranking of the deterministic candidates.
  if (provider && results.length > 1 && process.env.AI_SEARCH_LLM !== "false") {
    const prompt = `Here are candidate search results for the query: "${query}"

${results.map((r, i) => `${i + 1}. [${r.type}] ${r.title} — ${r.subtitle}`).join("\n")}

Rank these by relevance to the query. Reply ONLY with a numbered list of the original indices in order of relevance, e.g.:
1. 3
2. 1
3. 2`;
    const reply = await generateText([{ role: "user", content: prompt }]);
    if (reply) {
      const order = reply
        .split("\n")
        .map((l) => l.replace(/^\d+[.)]\s*/, "").trim())
        .map((l) => Number.parseInt(l, 10))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= results.length);
      if (order.length > 0) {
        const ranked = order.map((n) => results[n - 1]).filter(Boolean) as SearchResult[];
        const rest = results.filter((r) => !ranked.some((x) => x.id === r.id));
        results = [...ranked, ...rest].map((r, i) => ({ ...r, score: Math.max(40, r.score - i * 2) }));
      }
    } else {
      provider = null;
    }
  }

  res.json({ query, results, provider: provider ?? "deterministic", total: results.length });
}));

export default router;
