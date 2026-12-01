// Merge and dedupe decide which events reach the site and which are
// silently dropped, so they are worth pinning down. No network, no
// fixtures on disk — runs anywhere in well under a second.
import { mergeSources, dedupeKey } from './lib/merge-events.js';

let pass = 0, fail = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) { console.log('   got :', JSON.stringify(got)); console.log('   want:', JSON.stringify(want)); fail++; } else pass++;
};

// Same event, different punctuation/casing/whitespace across two sources
check('dedupeKey ignores punctuation and case',
  dedupeKey({ name: 'Winter at Seattle Center ', date_text: 'November 27 - Dec. 31, 2026' }),
  dedupeKey({ name: 'winter at seattle-center', date_text: 'November 27 – Dec 31, 2026' }));

// A time in parentheses must not change identity
check('dedupeKey ignores a parenthesised time',
  dedupeKey({ name: 'Tree lighting', date_text: 'November 30, 2026 (4 to 7 p.m.)' }),
  dedupeKey({ name: 'Tree lighting', date_text: 'November 30, 2026' }));

// Genuinely different events must not collide
const a = dedupeKey({ name: 'Tree lighting', date_text: 'November 30, 2026' });
const b = dedupeKey({ name: 'Tree lighting', date_text: 'December 14, 2026' });
check('different dates stay distinct', a === b, false);

// Priority: first source wins, later source fills only the gaps
const merged = mergeSources([
  { id: 'primary', events: [{ name: 'Gingerbread Village', date_text: 'Nov 19, 2026', neighborhood: 'Downtown', address: null, is_free: true }] },
  { id: 'secondary', events: [
      { name: 'gingerbread village!', date_text: 'Nov 19, 2026', neighborhood: 'SOMEWHERE ELSE', address: '123 Main St', is_free: false },
      { name: 'Unique to secondary', date_text: 'Dec 2, 2026' },
  ] },
]);
check('duplicate collapsed, unique kept', merged.items.length, 2);
check('winner keeps its own field', merged.items[0].neighborhood, 'Downtown');
check('loser fills only the null gap', merged.items[0].address, '123 Main St');
check('winner keeps is_free despite conflict', merged.items[0].is_free, true);
check('provenance recorded on winner', merged.items[0].source, 'primary');
check('provenance recorded on unique', merged.items[1].source, 'secondary');
check('per-source contribution counted', merged.counts, { primary: 1, secondary: 1 });

// A failing source contributes nothing but must not break the merge
const withFailure = mergeSources([
  { id: 'broken', events: [] },
  { id: 'working', events: [{ name: 'Still here', date_text: 'Dec 3, 2026' }] },
]);
check('empty source does not break merge', withFailure.items.length, 1);
check('nameless rows dropped', mergeSources([{ id: 'x', events: [{ date_text: 'Dec 3' }] }]).items.length, 0);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
