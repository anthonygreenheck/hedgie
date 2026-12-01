// Deciding what to send to Gemini, and folding the answers back in.
// Kept free of network code so the rules can be tested without quota.
//
// Every run audits every current event, so facts that changed upstream
// are picked up rather than frozen at whatever the first pass decided.
//
// That makes call count the thing to watch, since the free tier is
// reported at 20 requests a day on Flash. The savings therefore come
// from batching rather than from skipping: several events per call,
// source pages fetched over plain HTTP (which costs no quota), and no
// call at all when there is nothing to audit.

export const ENRICH_VERSION = 1;

// Identity has to survive the nightly refresh rewriting events.json,
// so it is the event's own fields rather than an array index.
export function enrichKey(event) {
  return `${event.name || ''}|${event.date_text || ''}`.toLowerCase();
}

// Already answered, and answered by the current prompt version? Then it
// costs nothing to keep. Re-asking the same question daily is the main
// way a job like this burns a free tier.
export function needsEnrichment(event) {
  if (!event || !event.name) return false;
  const e = event.inferred;
  if (!e) return true;
  return e.version !== ENRICH_VERSION;
}

// auditAll re-examines everything each run; incremental mode exists for
// when quota is tight and only new events matter.
export function selectForEnrichment(events, { limit = Infinity, auditAll = true } = {}) {
  const seen = new Set();
  const out = [];
  for (const event of events) {
    // Unconditional: an event with no name cannot be judged or matched
    // back, under either mode. This guard used to live inside
    // needsEnrichment, which audit-all skips.
    if (!event || !event.name) continue;
    if (!auditAll && !needsEnrichment(event)) continue;
    // Two sources describing one event is one question, not two.
    const key = enrichKey(event);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(event);
    if (out.length >= limit) break;
  }
  return out;
}

export function buildBatches(events, size) {
  const batches = [];
  for (let i = 0; i < events.length; i += size) {
    batches.push(events.slice(i, i + size));
  }
  return batches;
}

// Only the fields the model needs to judge. Sending the whole record
// would spend tokens on data it cannot improve.
export function promptFor(batch) {
  const rows = batch.map((e, i) => ({
    i,
    name: e.name,
    when: e.date_text,
    where: [e.neighborhood, e.address].filter(Boolean).join(', '),
    category: e.category,
    free: e.is_free,
    // Trimmed text from the event's own page, when it could be fetched.
    // This is where a missing time usually is.
    page: e._page ? e._page.slice(0, 1200) : null,
  }));

  return [
    'You are tagging Seattle events for an app that helps parents plan outings with children.',
    'For each event return a JSON object with this exact shape:',
    '{"i":<index>,"kid_suitable":<true|false>,"age_min":<int|null>,"age_max":<int|null>,"indoor":<true|false|null>,"time":"<e.g. 10am-5pm, or null>","why":"<max 12 words, or null>"}',
    '',
    'Rules:',
    '- kid_suitable false for anything centred on alcohol, nightlife, or adult audiences.',
    '- Use null where the information given does not support a judgement. Do not guess.',
    '- "time" only if the page text states one. Never infer a time from the event type.',
    '- "why" is a short reason a parent would care. Omit marketing language.',
    '- Return a JSON array only. No prose, no code fences.',
    '',
    JSON.stringify(rows),
  ].join('\n');
}

// Model output is untrusted: it may be malformed, may invent indexes,
// and may return types we did not ask for. Everything is checked
// against the batch it came from before it is allowed near the data.
export function parseEnrichment(text, batch) {
  let parsed;
  try {
    parsed = JSON.parse(String(text).replace(/^```(?:json)?|```$/gm, '').trim());
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  const out = [];
  for (const row of parsed) {
    const event = batch[row?.i];
    if (!event) continue;

    const int = (v) => (Number.isInteger(v) && v >= 0 && v <= 18 ? v : null);
    const bool = (v) => (typeof v === 'boolean' ? v : null);

    out.push({
      key: enrichKey(event),
      inferred: {
        version: ENRICH_VERSION,
        kid_suitable: bool(row.kid_suitable),
        age_min: int(row.age_min),
        age_max: int(row.age_max),
        indoor: bool(row.indoor),
        time: typeof row.time === 'string' && /\d/.test(row.time) ? row.time.trim().slice(0, 40) : null,
        why: typeof row.why === 'string' && row.why.trim() ? row.why.trim().slice(0, 120) : null,
      },
    });
  }
  return out;
}

// Inferred values live under their own key and never overwrite a
// scraped field. A guess must stay distinguishable from a fact.
export function applyEnrichment(events, results) {
  const byKey = new Map(results.map(r => [r.key, r.inferred]));
  let applied = 0;
  for (const event of events) {
    const inferred = byKey.get(enrichKey(event));
    if (!inferred) continue;
    event.inferred = inferred;
    applied += 1;
  }
  return applied;
}

// The scrape rewrites events.json from scratch, which used to drop every
// tag before the audit ran — so a failed or skipped Gemini run left the
// day with none. Re-attach yesterday's answers first; a successful audit
// then overwrites them. Stale tags beat no tags.
export function carryForward(items, previousItems) {
  const byKey = new Map();
  for (const e of previousItems || []) {
    if (e && e.inferred && e.name) byKey.set(enrichKey(e), e.inferred);
  }
  let carried = 0;
  for (const event of items) {
    const inferred = byKey.get(enrichKey(event));
    if (!inferred || event.inferred) continue;
    event.inferred = inferred;
    carried += 1;
  }
  return carried;
}
