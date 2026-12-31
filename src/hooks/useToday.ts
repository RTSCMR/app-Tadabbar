import { useMemo } from 'react';
import { useStore } from '@/data/store';
import { addDays, DayKey, dayKey, daysBetween, weekStart } from '@/domain/dates';
import { inPlan, planYearOf } from '@/domain/plan';
import { RETURNER_GAP } from '@/domain/points';
import { computeStreak } from '@/domain/streak';

export interface WeekDay { day: DayKey; read: boolean; protected: boolean; isToday: boolean; future: boolean }

/** Everything the Today screen needs, derived from the store. */
export function useToday() {
  const sessions = useStore((s) => s.sessions);
  const joinedAt = useStore((s) => s.profile.joinedAt);
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const currentId = useStore((s) => s.currentBookId);
  const today = dayKey();

  return useMemo(() => {
    const reading = Object.values(shelf).filter((e) => e.status === 'reading' && books[e.bookId]).map((e) => ({ entry: e, book: books[e.bookId] }));
    /** What to offer when nothing is being read: up to three books of the plan. */
    const year = planYearOf(today);
    const next = Object.values(shelf).filter((e) => e.status === 'paused' && inPlan(e, year) && books[e.bookId]).slice(0, 3)
      .map((e) => ({ entry: e, book: books[e.bookId] }));
    const readDays = new Set(sessions.map((s) => s.day));
    const streak = computeStreak(readDays, today);
    const fresh = daysBetween(joinedAt, today) < 7;
    const returning = !streak.readToday && (streak.daysAway ?? 0) >= RETURNER_GAP || (!!streak.repair && streak.repair.progress > 0);
    const start = weekStart(today);
    const week: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(start, i);
      return { day: d, read: readDays.has(d), protected: streak.protectedDays.includes(d), isToday: d === today, future: d > today };
    });
    const current = reading.find((r) => r.entry.bookId === currentId) ?? reading[0] ?? null;
    const minutesToday = sessions.filter((s) => s.day === today).reduce((a, s) => a + s.minutes, 0);
    return { today, streak, fresh, returning, week, reading, next, current, minutesToday, readDays };
  }, [sessions, joinedAt, shelf, books, currentId, today]);
}
