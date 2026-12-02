// "Tomorrow" and a picked date are day-shaped questions — what is this
// day like? — so they get the daytime window, 7am to 8pm. Nobody plans
// a 3am outing with a four-year-old.
//
// "Today" is a different question: what is left of now. So it is a
// rolling twelve hours from the hour in progress, and it crosses
// midnight rather than stopping at it. At 11pm that means 11pm through
// 11am tomorrow, which is the useful answer; clipping to the calendar
// day would leave one card and call it a forecast.
const DAY_START = 7;
const DAY_END = 20;
const TODAY_WINDOW_HOURS = 12;

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

export function hoursForDate(hours, target, now = new Date()) {
  if (!hours || !hours.length) return [];

  if (sameDay(target, now)) {
    const from = new Date(now);
    from.setMinutes(0, 0, 0);
    const to = new Date(from.getTime() + TODAY_WINDOW_HOURS * 3600000);

    return hours.filter(h => {
      const t = new Date(h.time);
      return !isNaN(t) && t >= from && t <= to;
    });
  }

  return hours.filter(h => {
    const t = new Date(h.time);
    if (isNaN(t)) return false;
    if (!sameDay(t, target)) return false;
    return t.getHours() >= DAY_START && t.getHours() <= DAY_END;
  });
}

// Several Seattle museums waive admission on the first Thursday of the
// month, which is the single most useful money-saving fact the app can
// carry — but only if it says which Thursday, and whether that is
// today. Kept here with the other date maths so it can be tested.
export function firstThursdayOf(year, month) {
  const first = new Date(year, month, 1);
  // 4 = Thursday. Step forward to the first one.
  const offset = (4 - first.getDay() + 7) % 7;
  return new Date(year, month, 1 + offset);
}

// The next first-Thursday that has not already passed — this month's if
// it is still ahead, otherwise next month's.
export function nextFirstThursday(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisMonth = firstThursdayOf(today.getFullYear(), today.getMonth());
  if (thisMonth >= today) return thisMonth;
  return firstThursdayOf(today.getFullYear(), today.getMonth() + 1);
}

export function isFirstThursday(date, now = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return d.getTime() === firstThursdayOf(d.getFullYear(), d.getMonth()).getTime();
}
