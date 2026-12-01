// "Today" and "Tomorrow" (and now any single picked date) are hourly
// questions — will it clear up this afternoon? Overnight hours are
// dropped: nobody plans a 3am outing with a four-year-old. For today,
// hours already past are dropped too; past 8pm that would leave nothing
// at all, so late in the evening the window extends to the end of the day
// rather than showing an empty strip.
const DAY_START = 7;
const DAY_END = 20;

function hoursOnDay(hours, date, startHour, endHour) {
  return hours.filter(h => {
    const t = new Date(h.time);
    if (isNaN(t)) return false;
    if (t.getFullYear() !== date.getFullYear() || t.getMonth() !== date.getMonth()
        || t.getDate() !== date.getDate()) return false;
    return t.getHours() >= startHour && t.getHours() <= endHour;
  });
}

export function hoursForDate(hours, target, now = new Date()) {
  if (!hours || !hours.length) return [];

  const isToday = target.getFullYear() === now.getFullYear()
    && target.getMonth() === now.getMonth()
    && target.getDate() === now.getDate();

  const lateInTheDay = isToday && now.getHours() > DAY_END;
  const startHour = isToday ? Math.max(DAY_START, now.getHours()) : DAY_START;
  const endHour = lateInTheDay ? 23 : DAY_END;

  const todays = hoursOnDay(hours, target, startHour, endHour);
  if (!lateInTheDay) return todays;

  // Late at night, today's remaining hours are down to one or two before
  // midnight — not enough to scroll through. Backfill with tomorrow's
  // daytime hours so the strip keeps going instead of stopping dead.
  const tomorrow = new Date(target.getFullYear(), target.getMonth(), target.getDate() + 1);
  return [...todays, ...hoursOnDay(hours, tomorrow, DAY_START, DAY_END)];
}
