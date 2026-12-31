import type { ShelfEntry } from '@/data/types';
import { countLabel } from './arabic';
import { addDays, DayKey, daysBetween, shortDate } from './dates';

/** When a reader means to read a book: now, in this year's plan, or some day. */
export type When = 'now' | 'plan' | 'later';

/** The year being planned. From the middle of December that is the next one. */
export function planYearOf(today: DayKey): number {
  const year = Number(today.slice(0, 4));
  return today.slice(5) >= '12-15' ? year + 1 : year;
}

/**
 * On the shelf but never opened. It is saved as paused at page 0, a state every version
 * of the app and the server already know, so an older phone still shows the book.
 */
export const notStarted = (e: ShelfEntry) => e.status === 'paused' && !e.page;

export const inPlan = (e: ShelfEntry, year: number) => e.status !== 'done' && e.planYear === year;

export function whenOf(e: ShelfEntry, year: number): When {
  return e.status === 'reading' ? 'now' : inPlan(e, year) ? 'plan' : 'later';
}

/** The books of a year in the order they stand on its shelf: finished, being read, then still to come. */
export function yearBooks(entries: ShelfEntry[], year: number): { done: ShelfEntry[]; ahead: ShelfEntry[] } {
  const done = entries.filter((e) => e.status === 'done' && e.finishedAt?.startsWith(String(year)))
    .sort((a, b) => a.finishedAt!.localeCompare(b.finishedAt!));
  const share = (e: ShelfEntry) => (e.pages ? e.page / e.pages : 0);
  const ahead = entries.filter((e) => e.status === 'reading' || inPlan(e, year))
    .sort((a, b) => Number(b.status === 'reading') - Number(a.status === 'reading') || share(b) - share(a));
  return { done, ahead };
}

export const booksLabel = (n: number) => (n ? countLabel(n, 'كتاب واحد', 'كتابين', 'كتب', 'كتاب') : '0 كتاب');

/** The three kinds of reader the plan screen offers. Any other number is fine too. */
export const READER_KINDS: [number, string][] = [[6, 'متأني'], [12, 'منتظم'], [24, 'نهم']];

/** What a yearly goal means in practice: "كتاب كل شهر". */
export function rhythm(goal: number): string {
  if (goal === 1) return 'كتاب واحد في السنة';
  if (goal === 12) return 'كتاب كل شهر';
  if (goal === 24) return 'كتابين كل شهر';
  const days = 365 / goal;
  if (days < 1.5) return 'كتاب كل يوم تقريبًا';
  if (days < 6.5) return `كتاب كل ${countLabel(Math.round(days), 'يوم', 'يومين', 'أيام')} تقريبًا`;
  if (days < 45) return `كتاب كل ${countLabel(Math.round(days / 7), 'أسبوع', 'أسبوعين', 'أسابيع')} تقريبًا`;
  return `كتاب كل ${countLabel(Math.round(days / 30.4), 'شهر', 'شهرين', 'شهور')}${goal === 6 ? '' : ' تقريبًا'}`;
}

/** The last day to finish book number `n` and still be on pace. */
export function dueDay(n: number, goal: number, year: number): DayKey {
  const start = `${year}-01-01`;
  return addDays(start, Math.ceil((n / goal) * daysBetween(start, `${year + 1}-01-01`)) - 1);
}

/** Where the reader stands and what comes next. Someone behind, or who started late, hears what is left, not a date gone by. */
export function planNote(done: number, goal: number, year: number, today: DayKey): string {
  if (done >= goal) return `وصلت هدف ${year}. كل كتاب بعده زيادة.`;
  const due = dueDay(done + 1, goal, year);
  if (due < today) return `باقي ${booksLabel(goal - done)} لين نهاية السنة. خلّص كتابك الجاي وتقرّب.`;
  return `${done ? 'كتابك الجاي' : 'أول كتاب'} موعده ${shortDate(due)}.`;
}
