import type { Recurrence, Schedule } from "./api";

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Whether `schedule` fires on the given YYYY-MM-DD date. */
export function occursOn(schedule: Schedule, dateKey: string): boolean {
  const r = schedule.recurrence;
  if (r.type === "once") return r.date === dateKey;
  if (dateKey < r.startDate) return false;
  if (r.endDate && dateKey > r.endDate) return false;
  if (r.type === "daily") return true;
  const weekday = new Date(`${dateKey}T00:00:00`).getDay();
  return r.weekdays.includes(weekday);
}

/** Maps every date in [monthStart, monthEnd] (inclusive) that has at least
 * one occurrence to the schedules firing that day — computed once per
 * render of the visible month, not per cell. */
export function occurrencesByDate(schedules: Schedule[], monthStart: Date, daysInMonth: number): Map<string, Schedule[]> {
  const map = new Map<string, Schedule[]>();
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(monthStart.getFullYear(), monthStart.getMonth(), day);
    const key = toDateKey(date);
    const matches = schedules.filter((s) => occursOn(s, key));
    if (matches.length) map.set(key, matches);
  }
  return map;
}

export function describeRecurrence(r: Recurrence): string {
  if (r.type === "once") return `Once on ${r.date}`;
  if (r.type === "daily") return r.endDate ? `Daily, ${r.startDate} through ${r.endDate}` : `Daily, starting ${r.startDate}`;
  const days = r.weekdays
    .slice()
    .sort((a, b) => a - b)
    .map((d) => WEEKDAY_NAMES[d])
    .join(", ");
  return r.endDate ? `Weekly on ${days}, ${r.startDate} through ${r.endDate}` : `Weekly on ${days}, starting ${r.startDate}`;
}
