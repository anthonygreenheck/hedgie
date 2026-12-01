// hoursForDate decides whether a day gets the hourly strip or the daily
// fallback card — including for a date picked from the calendar, which
// used to fall straight to the daily card even when hourly data for that
// day existed. No network, no fixtures on disk.
import { hoursForDate } from '../src/lib/forecast.js';

let pass = 0, fail = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) { console.log('   got :', JSON.stringify(got)); console.log('   want:', JSON.stringify(want)); fail++; } else pass++;
};

const hours = [
  { time: '2026-12-01T06:00', temp_f: 40 },
  { time: '2026-12-01T09:00', temp_f: 44 },
  { time: '2026-12-01T13:00', temp_f: 50 },
  { time: '2026-12-01T21:00', temp_f: 46 },
  { time: '2026-12-01T23:00', temp_f: 42 },
  { time: '2026-12-02T02:00', temp_f: 38 },
  { time: '2026-12-02T06:00', temp_f: 39 },
  { time: '2026-12-02T10:00', temp_f: 45 },
  { time: '2026-12-02T15:00', temp_f: 52 },
  { time: '2026-12-02T22:00', temp_f: 44 },
  { time: '2026-12-03T10:00', temp_f: 47 },
];

// A picked date that matches today keeps only the daytime hours from
// the current hour onward — this is the exact path a calendar pick now
// takes, where it used to be skipped entirely in favour of a daily card.
check('picked date equal to today trims to daytime from now',
  hoursForDate(hours, new Date(2026, 11, 1), new Date(2026, 11, 1, 8, 30)).map(h => h.time),
  ['2026-12-01T09:00', '2026-12-01T13:00']);

// A picked date in the future (not today) gets the full 7am-8pm window,
// unaffected by the current wall-clock hour.
check('picked future date gets the full daytime window',
  hoursForDate(hours, new Date(2026, 11, 2), new Date(2026, 11, 1, 23, 0)).map(h => h.time),
  ['2026-12-02T10:00', '2026-12-02T15:00']);

// Late at night "today" would otherwise leave only an hour or two before
// midnight, so the window now rolls into tomorrow's daytime hours too —
// rather than leaving the strip to scroll through just about nothing.
check('today after 8pm backfills with tomorrow\'s daytime hours',
  hoursForDate(hours, new Date(2026, 11, 1), new Date(2026, 11, 1, 21, 30)).map(h => h.time),
  ['2026-12-01T21:00', '2026-12-01T23:00', '2026-12-02T10:00', '2026-12-02T15:00']);

// Right before midnight, today contributes just its last hour, but the
// strip still has a full tomorrow to scroll through.
check('11:30pm today backfills rather than showing a single hour',
  hoursForDate(hours, new Date(2026, 11, 1), new Date(2026, 11, 1, 23, 30)).map(h => h.time),
  ['2026-12-01T23:00', '2026-12-02T10:00', '2026-12-02T15:00']);

// The backfill reaches one day ahead only — it doesn't cascade into the
// day after, and tomorrow's own overnight hours stay excluded.
check('backfill stops at tomorrow, overnight hours stay excluded',
  hoursForDate(hours, new Date(2026, 11, 1), new Date(2026, 11, 1, 23, 30)).map(h => h.time).includes('2026-12-03T10:00')
    || hoursForDate(hours, new Date(2026, 11, 1), new Date(2026, 11, 1, 23, 30)).map(h => h.time).includes('2026-12-02T02:00')
    || hoursForDate(hours, new Date(2026, 11, 1), new Date(2026, 11, 1, 23, 30)).map(h => h.time).includes('2026-12-02T22:00'),
  false);

// Earlier in the day (before 8pm), today's own window isn't exhausted
// yet, so there's nothing to back-fill for — only today's hours show.
check('before 8pm today does not backfill tomorrow',
  hoursForDate(hours, new Date(2026, 11, 1), new Date(2026, 11, 1, 14, 0)).map(h => h.time).some(t => t.startsWith('2026-12-02')),
  false);

// A picked date with no matching hourly entries (outside the forecast's
// reach) falls back to nothing, so the caller can show the daily card.
check('picked date outside the forecast window returns none',
  hoursForDate(hours, new Date(2026, 11, 10), new Date(2026, 11, 1, 8, 0)),
  []);

check('no hourly data at all returns none',
  hoursForDate([], new Date(2026, 11, 1), new Date(2026, 11, 1, 8, 0)),
  []);

check('an unparseable hour is dropped rather than crashing',
  hoursForDate([{ time: 'not-a-date' }, { time: '2026-12-01T09:00', temp_f: 44 }], new Date(2026, 11, 1), new Date(2026, 11, 1, 8, 0)).length,
  1);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
