import { addDays, DayKey, daysBetween, weekStart } from './dates';

export interface SessionLike { day: DayKey; minutes: number; toPage: number; fromPage: number }

/** 12 weeks × 7 days of minutes read, oldest week first, Saturday first. */
export function heatmap(sessions: SessionLike[], today: DayKey, weeks = 12): { day: DayKey; minutes: number; future: boolean }[][] {
  const byDay = new Map<DayKey, number>();
  for (const s of sessions) byDay.set(s.day, (byDay.get(s.day) ?? 0) + s.minutes);
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(first, w * 7 + d);
      return { day, minutes: byDay.get(day) ?? 0, future: day > today };
    }),
  );
}

/** Pages read per week for the last n weeks, oldest first. */
export function pagesPerWeek(sessions: SessionLike[], today: DayKey, weeks = 8): number[] {
  const start = addDays(weekStart(today), -7 * (weeks - 1));
  const out = Array(weeks).fill(0);
  for (const s of sessions) {
    if (s.day < start || s.day > today) continue;
    const idx = Math.floor(daysBetween(start, s.day) / 7);
    if (idx >= 0 && idx < weeks) out[idx] += Math.max(0, s.toPage - s.fromPage);
  }
  return out;
}

export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60), m = total % 60;
  if (!h) return `${m} دقيقة`;
  if (!m) return h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : `${h} ساعات`;
  return `${h} س ${m} د`;
}
