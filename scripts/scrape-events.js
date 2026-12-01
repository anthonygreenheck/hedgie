// Collects events from every configured source, merges them into one
// list, and writes data/events.json.
//
// Each source is a module in ./sources exporting { id, label, fetchEvents }.
// Adding one means writing that file and listing it below — no changes
// here or in the site.
//
// Sources are listed in priority order: when two of them describe the
// same event, the earlier one's version is kept.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { mergeSources } from "./lib/merge-events.js";
import { carryForward } from "./lib/enrich.js";
import * as events12 from "./sources/events12.js";

const SOURCES = [events12];

async function collect() {
  const results = [];
  const report = [];

  for (const source of SOURCES) {
    try {
      const events = await source.fetchEvents();
      results.push({ id: source.id, events });
      report.push({ id: source.id, label: source.label, status: "ok", fetched: events.length });
      console.log(`${source.id}: ${events.length} events`);
    } catch (err) {
      // One broken source must not take the others down with it. Stale or
      // partial data beats a blank page, so record the failure and carry on.
      results.push({ id: source.id, events: [] });
      report.push({ id: source.id, label: source.label, status: "error", fetched: 0, error: err.message });
      console.error(`${source.id}: FAILED — ${err.message}`);
    }
  }

  const { items, counts } = mergeSources(results);

  const outPath = new URL("../data/events.json", import.meta.url);
  let previous = null;
  try {
    previous = JSON.parse(await readFile(outPath, "utf8"));
  } catch {
    // First run, or an unreadable file — nothing to carry.
  }
  const carried = carryForward(items, previous?.items);
  if (carried) console.log(`Carried forward Gemini tags for ${carried} event(s)`);
  for (const entry of report) entry.contributed = counts[entry.id] ?? 0;

  const ok = report.filter((r) => r.status === "ok").length;
  const status = items.length === 0 ? "error" : ok === report.length ? "ok" : "partial";

  await mkdir(new URL("../data/", import.meta.url), { recursive: true });
  await writeFile(
    outPath,
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        source: report.map((r) => r.label).join("; "),
        status,
        sources: report,
        // Kept until the audit step rewrites them, so /status can still
        // say when the tags were last refreshed if today's audit fails.
        ...(previous?.enriched_at && {
          enriched_at: previous.enriched_at,
          enriched_by: previous.enriched_by,
          enrich_calls: previous.enrich_calls,
        }),
        items,
      },
      null,
      2
    ) + "\n"
  );

  const duplicates = report.reduce((n, r) => n + r.fetched, 0) - items.length;
  console.log(`Wrote ${items.length} events (${duplicates} duplicate(s) merged); status: ${status}`);

  if (items.length === 0) {
    throw new Error("Every source failed — treating as a failure so CI surfaces it");
  }
}

collect().catch((err) => {
  console.error(err);
  process.exit(1);
});
