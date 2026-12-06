import { addDays, DayKey, daysBetween, weekStart } from './dates';

export const PROTECTIONS_PER_WEEK = 2;
export const REPAIR_DAYS = 3;
/** A broken streak can be restored if the reader comes back within this many days of the break. */
export const REPAIR_WINDOW = 30;

export interface StreakResult {
  /** Reading days in the live streak (protected days bridge gaps but don't add). */
  current: number;
  longest: number;
  /** Missed days that a protection covered, in the live streak. */
  protectedDays: DayKey[];
  protectionsLeftThisWeek: number;
  /** Set while a reader who broke a streak is working to get it back. */
  repair: { target: number; progress: number } | null;
  /** True once a repair has been completed in the live streak. */
  restored: boolean;
  lastRead: DayKey | null;
  /** Whole days since the last reading day (0 = read today). */
  daysAway: number | null;
  readToday: boolean;
}

/**
 * Streak rules from the design:
 * 1. Reading any book on a day counts.
 * 2. Two protection days per week (Saturday-based) are spent automatically on missed days.
 * 3. After a break, reading 3 days in a row brings the old streak back.
 * Today never breaks a streak: it is still open.
 */
export function computeStreak(readDays: Iterable<DayKey>, today: DayKey): StreakResult {
  const days = new Set(readDays);
  const sorted = [...days].filter((d) => d <= today).sort();
  const empty: StreakResult = {
    current: 0, longest: 0, protectedDays: [], protectionsLeftThisWeek: PROTECTIONS_PER_WEEK,
    repair: null, restored: false, lastRead: null, daysAway: null, readToday: false,
  };
  if (!sorted.length) return empty;

  const usedByWeek = new Map<DayKey, number>();
  let run = { count: 0, consecutive: 0, start: sorted[0], protectedDays: [] as DayKey[], restored: false };
  let longest = 0;
  let candidate: { count: number; brokeOn: DayKey } | null = null;

  for (let d = sorted[0]; d <= today; d = addDays(d, 1)) {
    if (days.has(d)) {
      run.count++;
      run.consecutive++;
      if (
        !run.restored && candidate && run.consecutive === REPAIR_DAYS && run.count === REPAIR_DAYS &&
        daysBetween(candidate.brokeOn, run.start) <= REPAIR_WINDOW
      ) {
        run.count += candidate.count;
        run.restored = true;
        candidate = null;
      }
      longest = Math.max(longest, run.count);
      continue;
    }
    if (d === today) break; // today is still open
    run.consecutive = 0;
    const wk = weekStart(d);
    const used = usedByWeek.get(wk) ?? 0;
    if (run.count > 0 && used < PROTECTIONS_PER_WEEK) {
      usedByWeek.set(wk, used + 1);
      run.protectedDays.push(d);
      continue;
    }
    if (run.count > 0) candidate = { count: run.count, brokeOn: d };
    run = { count: 0, consecutive: 0, start: addDays(d, 1), protectedDays: [], restored: false };
  }

  const lastRead = sorted[sorted.length - 1];
  const eligible = candidate && !run.restored && daysBetween(candidate.brokeOn, today) <= REPAIR_WINDOW + REPAIR_DAYS;
  const repair = eligible && candidate && run.count === run.consecutive
    ? { target: candidate.count, progress: run.consecutive }
    : null;

  return {
    current: run.count,
    longest,
    protectedDays: run.protectedDays,
    protectionsLeftThisWeek: PROTECTIONS_PER_WEEK - (usedByWeek.get(weekStart(today)) ?? 0),
    repair,
    restored: run.restored,
    lastRead,
    daysAway: daysBetween(lastRead, today),
    readToday: days.has(today),
  };
}
