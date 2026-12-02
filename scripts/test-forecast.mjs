// hoursForDate decides whether a day gets the hourly strip or the daily
// fallback card — including for a date picked from the calendar, which
// used to fall straight to the daily card even when hourly data for that
// day existed. No network, no fixtures on disk.
import { hoursForDate, firstThursdayOf, nextFirstThursday, isFirstThursday } from '../src/lib/forecast.js';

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
  { time: '2026-12-02T10:00', temp_f: 45 },
];

// Today is a rolling twelve hours from the hour in progress, so from
// 08:30 the window runs to 20:00 and 21:00 falls outside it.
check('today rolls twelve hours forward from now',
  hoursForDate(hours, new Date(2026, 11, 1), new Date(2026, 11, 1, 8, 30)).map(h => h.time),
  ['2026-12-01T09:00', '2026-12-01T13:00']);

// The case this change exists for: late at night the window must cross
// midnight rather than stopping at it. 11pm reaches 11am tomorrow.
check('today at 11pm crosses midnight into tomorrow',
  hoursForDate(hours, new Date(2026, 11, 1), new Date(2026, 11, 1, 23, 10)).map(h => h.time),
  ['2026-12-02T10:00']);

// A picked date in the future (not today) gets the full 7am-8pm window,
// unaffected by the current wall-clock hour.
check('picked future date gets the full daytime window',
  hoursForDate(hours, new Date(2026, 11, 2), new Date(2026, 11, 1, 23, 0)).map(h => h.time),
  ['2026-12-02T10:00']);

// Evening still includes the hour in progress. From 21:00 the window
// closes at 09:00, so tomorrow's 10:00 entry is correctly outside it —
// the span is twelve hours, not "everything after now".
check('today after 8pm keeps the current hour',
  hoursForDate(hours, new Date(2026, 11, 1), new Date(2026, 11, 1, 21, 0)).map(h => h.time),
  ['2026-12-01T21:00']);

// Twelve hours is the span, counted from the top of the current hour.
check('the window is twelve hours wide, not more',
  (() => {
    const dense = Array.from({ length: 30 }, (_, i) =>
      ({ time: `2026-12-01T${String(i % 24).padStart(2, '0')}:00`.replace('2026-12-01T', i < 24 ? '2026-12-01T' : '2026-12-02T') }));
    return hoursForDate(dense, new Date(2026, 11, 1), new Date(2026, 11, 1, 10, 0)).length;
  })(),
  13);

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

// --- first Thursday: the free-museum day ---
// December 2026 starts on a Tuesday, so the first Thursday is the 3rd.
check('finds the first Thursday of December 2026',
  firstThursdayOf(2026, 11).toDateString(), 'Thu Dec 03 2026');
// January 2027 starts on a Friday — the first Thursday is a week in,
// which is the case a naive "first week" assumption gets wrong.
check('finds the first Thursday of January 2027',
  firstThursdayOf(2027, 0).toDateString(), 'Thu Jan 07 2027');

check('before it, next is this month',
  nextFirstThursday(new Date(2026, 11, 1, 12)).toDateString(), 'Thu Dec 03 2026');
check('on the day, next is still today',
  nextFirstThursday(new Date(2026, 11, 3, 23, 59)).toDateString(), 'Thu Dec 03 2026');
check('after it, next rolls to the following month',
  nextFirstThursday(new Date(2026, 11, 4, 0, 1)).toDateString(), 'Thu Jan 07 2027');
check('late in the month it still rolls forward correctly',
  nextFirstThursday(new Date(2026, 11, 31, 12)).toDateString(), 'Thu Jan 07 2027');

check('isFirstThursday true on the day', isFirstThursday(new Date(2026, 11, 3)), true);
check('isFirstThursday false on a later Thursday', isFirstThursday(new Date(2026, 11, 10)), false);
check('isFirstThursday false on a non-Thursday', isFirstThursday(new Date(2026, 11, 1)), false);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
