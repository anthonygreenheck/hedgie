// The rules that decide what reaches Gemini, and what the model is
// allowed to change once it answers. Both matter more than the network
// call: one controls the bill, the other controls whether a guess can
// masquerade as a scraped fact. No network, no key, no quota.
import {
  selectForEnrichment, buildBatches, promptFor, parseEnrichment,
  applyEnrichment, enrichKey, needsEnrichment, ENRICH_VERSION, carryForward,
} from './lib/enrich.js';

let pass = 0, fail = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) { console.log('   got :', JSON.stringify(got)); console.log('   want:', JSON.stringify(want)); fail++; } else pass++;
};

const ev = (name, extra = {}) => ({ name, date_text: 'Dec 5, 2026', ...extra });

// --- selection ---
check('audits everything by default',
  selectForEnrichment([ev('A'), ev('B', { inferred: { version: ENRICH_VERSION } })]).length, 2);
check('incremental mode skips current enrichment',
  selectForEnrichment([ev('A'), ev('B', { inferred: { version: ENRICH_VERSION } })], { auditAll: false }).length, 1);
check('incremental mode re-does a stale version',
  selectForEnrichment([ev('B', { inferred: { version: 0 } })], { auditAll: false }).length, 1);
check('duplicate events are one question',
  selectForEnrichment([ev('Tree Lighting'), ev('tree lighting')]).length, 1);
check('nameless rows are never sent', selectForEnrichment([{ date_text: 'Dec 5' }]).length, 0);
check('limit caps the batch', selectForEnrichment([ev('A'), ev('B'), ev('C')], { limit: 2 }).length, 2);

// --- batching: this is the call budget ---
check('134 events at 5 per call', buildBatches(Array.from({ length: 134 }, (_, i) => ev(`E${i}`)), 5).length, 27);
check('last batch keeps the remainder', buildBatches([ev('A'), ev('B'), ev('C')], 2).map(b => b.length), [2, 1]);
check('no events, no calls', buildBatches([], 5).length, 0);

// --- prompt ---
const p = promptFor([ev('Lights', { _page: 'Doors open 4 p.m. until 7 p.m.' })]);
check('prompt carries page text', /Doors open 4 p.m./.test(p), true);
check('prompt forbids inventing a time', /Never infer a time/.test(p), true);

// --- parsing untrusted output ---
const batch = [ev('A'), ev('B')];
check('clean output parses',
  parseEnrichment('[{"i":0,"kid_suitable":true,"age_min":3,"age_max":8,"indoor":true,"time":"10am-5pm","why":"Free craft tables"}]', batch)[0].inferred,
  { version: ENRICH_VERSION, kid_suitable: true, age_min: 3, age_max: 8, indoor: true, time: '10am-5pm', why: 'Free craft tables' });
check('code fences tolerated',
  parseEnrichment('```json\n[{"i":1,"kid_suitable":false}]\n```', batch).length, 1);
check('malformed JSON yields nothing', parseEnrichment('not json at all', batch), []);
check('non-array yields nothing', parseEnrichment('{"i":0}', batch), []);
check('invented index is dropped', parseEnrichment('[{"i":99,"kid_suitable":true}]', batch), []);
check('out-of-range age rejected',
  parseEnrichment('[{"i":0,"age_min":45,"age_max":3}]', batch)[0].inferred.age_min, null);
check('non-boolean suitability rejected',
  parseEnrichment('[{"i":0,"kid_suitable":"yes"}]', batch)[0].inferred.kid_suitable, null);
check('time without digits rejected',
  parseEnrichment('[{"i":0,"time":"all day long"}]', batch)[0].inferred.time, null);
check('empty why becomes null',
  parseEnrichment('[{"i":0,"why":"   "}]', batch)[0].inferred.why, null);

// --- applying: a guess must never overwrite a fact ---
const events = [ev('A', { is_free: true, date_text: 'Dec 5, 2026', category: 'festival, art fair' })];
applyEnrichment(events, parseEnrichment('[{"i":0,"kid_suitable":false,"time":"6pm-9pm"}]', [events[0]]));
check('scraped fields untouched',
  { free: events[0].is_free, date: events[0].date_text, cat: events[0].category },
  { free: true, date: 'Dec 5, 2026', cat: 'festival, art fair' });
check('inference lands under its own key', events[0].inferred.kid_suitable, false);
check('inference is version stamped', events[0].inferred.version, ENRICH_VERSION);
check('unmatched result applies to nothing', applyEnrichment([ev('Z')], [{ key: 'nope', inferred: {} }]), 0);

check('key ignores case', enrichKey(ev('Tree Lighting')), enrichKey(ev('tree lighting')));
check('needsEnrichment on a fresh event', needsEnrichment(ev('A')), true);

// --- carry forward ---
{
  const prev = [ev('Tree Lighting', { inferred: { version: 1, kid_suitable: true } })];
  const fresh = [ev('tree lighting'), ev('New Thing')];
  check('carryForward re-attaches by key', carryForward(fresh, prev), 1);
  check('carried tags land on the match', fresh[0].inferred.kid_suitable, true);
  check('unmatched event stays untagged', fresh[1].inferred, undefined);
  const tagged = [ev('Tree Lighting', { inferred: { version: 1, kid_suitable: false } })];
  carryForward(tagged, prev);
  check('carryForward never overwrites a newer tag', tagged[0].inferred.kid_suitable, false);
  check('carryForward tolerates no previous file', carryForward([ev('A')], undefined), 0);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
