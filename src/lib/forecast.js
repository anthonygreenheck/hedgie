// "Today" and "Tomorrow" (and now any single picked date) are hourly
// questions — will it clear up this afternoon? Overnight hours are
// dropped: nobody plans a 3am outing with a four-year-old. For today,
// hours already past are dropped too; past 8pm that would leave nothing
// at all, so late in the evening the window extends to the end of the day
// rather than showing an empty strip.
const DAY_START = 7;
const DAY_END = 20;

export function hoursForDate(hours, target, now = new Date()) {
  if (!hours || !hours.length) return [];

  const isToday = target.getFullYear() === now.getFullYear()
    && target.getMonth() === now.getMonth()
    && target.getDate() === now.getDate();

  const lateInTheDay = isToday && now.getHours() > DAY_END;
  const startHour = isToday ? Math.max(DAY_START, now.getHours()) : DAY_START;
  const endHour = lateInTheDay ? 23 : DAY_END;

  return hours.filter(h => {
    const t = new Date(h.time);
    if (isNaN(t)) return false;
    if (t.getFullYear() !== target.getFullYear() || t.getMonth() !== target.getMonth()
        || t.getDate() !== target.getDate()) return false;
    if (t.getHours() < startHour || t.getHours() > endHour) return false;
    return true;
  });
}
