// Audits every event in data/events.json against Gemini and writes the
// model's judgements into an `inferred` block on each one.
//
// Two things this deliberately does not do: overwrite anything scraped,
// and invent facts. Inferred values live under their own key, and the
// prompt is told to return null rather than guess.
//
// Call budget: the free tier is reported at 20 requests/day on Flash
// and 500 on Flash-Lite. Events are batched (default 5 per call, so
// ~27 calls for 134 events), and each event's own page is fetched over
// plain HTTP first — that costs no quota and is where missing times
// usually are.
import { readFile, writeFile } from "node:fs/promises";
import {
  selectForEnrichment, buildBatches, promptFor, parseEnrichment, applyEnrichment,
} from "./lib/enrich.js";

const MODEL = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
const BATCH_SIZE = Number(process.env.ENRICH_BATCH_SIZE || 5);
const MAX_CALLS = Number(process.env.ENRICH_MAX_CALLS || 40);
const USER_AGENT = "HedgieBot/1.0 (+personal hobby project)";

const API = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

// Best-effort, and failure is fine: no page just means the model judges
// from the listing alone.
async function fetchPage(url) {
  if (!url) return null;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  } catch {
    return null;
  }
}

async function callGemini(key, prompt) {
  const res = await fetch(`${API(MODEL)}?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0, responseMimeType: "application/json" },
    }),
    signal: AbortSignal.timeout(60000),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini ${res.status}: ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
}

async function main() {
  const key = process.env.GEMINI_API_KEY;
  const path = new URL("../data/events.json", import.meta.url);
  const file = JSON.parse(await readFile(path, "utf8"));

  if (!key) {
    // No secret configured is a skip, not a failure — the site is fine
    // without enrichment and CI should not go red over it.
    console.log("GEMINI_API_KEY not set; skipping enrichment.");
    return;
  }

  const todo = selectForEnrichment(file.items, { auditAll: true });
  if (todo.length === 0) {
    console.log("Nothing to audit.");
    return;
  }

  // Pages first: plain HTTP, no quota, and the batches are worth more
  // with them than without.
  const pages = await Promise.all(todo.map(e => fetchPage(e.source_url)));
  todo.forEach((e, i) => { e._page = pages[i]; });
  console.log(`Fetched ${pages.filter(Boolean).length}/${todo.length} event pages`);

  const batches = buildBatches(todo, BATCH_SIZE).slice(0, MAX_CALLS);
  let applied = 0, failed = 0;

  for (const [n, batch] of batches.entries()) {
    try {
      const text = await callGemini(key, promptFor(batch));
      const results = parseEnrichment(text, batch);
      applied += applyEnrichment(file.items, results);
      console.log(`batch ${n + 1}/${batches.length}: ${results.length} judged`);
    } catch (err) {
      // One bad batch must not lose the others, nor the existing data.
      failed += 1;
      console.error(`batch ${n + 1}/${batches.length} failed: ${err.message}`);
    }
  }

  for (const e of file.items) delete e._page;

  file.enriched_at = new Date().toISOString();
  file.enriched_by = MODEL;
  file.enrich_calls = batches.length;
  await writeFile(path, JSON.stringify(file, null, 2) + "\n");

  console.log(`Enriched ${applied} events in ${batches.length} call(s); ${failed} batch(es) failed.`);
  if (applied === 0 && failed > 0) {
    throw new Error("Every batch failed — surfacing so the run goes red");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
