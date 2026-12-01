// Merging events from more than one source needs two things the single
// scraper never had: a normalised shape every source produces, and a way
// to recognise the same event arriving twice. Both live here so adding a
// source stays a small, self-contained file.

// The shape the site reads. Keeping it explicit means a source that
// forgets a field produces null rather than an undefined that silently
// disappears through JSON.stringify.
export function normalizeEvent(raw, sourceId) {
  return {
    name: raw.name ?? null,
    is_free: raw.is_free ?? null,
    date_text: raw.date_text ?? null,
    neighborhood: raw.neighborhood ?? null,
    distance_from_downtown: raw.distance_from_downtown ?? null,
    address: raw.address ?? null,
    source_url: raw.source_url ?? null,
    category: raw.category ?? null,
    description: raw.description ?? null,
    source: sourceId,
  };
}

// Two listings of the same festival will not match on string equality —
// "Winter at Seattle Center" vs "Winter at Seattle Center ". Compare on a
// flattened name plus the first date mentioned, which is stable across
// sources in a way that punctuation and casing are not.
export function dedupeKey(event) {
  const name = (event.name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const firstDate = (event.date_text || "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .split(/\s*[-–]\s*/)[0]
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return `${name}|${firstDate}`;
}

// Earlier sources win. Callers pass them in priority order, so the
// better-trusted source keeps its version of a duplicated event — but a
// later source can still fill in fields the winner left empty, since a
// duplicate is usually the same event described with different detail.
export function mergeSources(results) {
  const byKey = new Map();
  const counts = {};

  for (const { id, events } of results) {
    counts[id] = 0;
    for (const raw of events) {
      const event = normalizeEvent(raw, id);
      if (!event.name) continue;

      const key = dedupeKey(event);
      const existing = byKey.get(key);

      if (!existing) {
        byKey.set(key, event);
        counts[id] += 1;
        continue;
      }

      // Same event, second source: keep the winner, borrow what it lacks.
      for (const field of Object.keys(event)) {
        if (field === "source") continue;
        if (existing[field] == null && event[field] != null) {
          existing[field] = event[field];
        }
      }
    }
  }

  return { items: [...byKey.values()], counts };
}
