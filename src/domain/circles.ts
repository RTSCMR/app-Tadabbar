import { countLabel, normalizeArabic } from './arabic';
import { DayKey, dayName, daysBetween, shortDate } from './dates';

/** A public circle as the server lists it (list_circles in supabase/migrations). */
export interface Circle {
  id: string;
  book_id: string;
  title: string;
  author: string;
  pages: number;
  cover: string;
  ink: string;
  isbn: string | null;
  starts_on: DayKey;
  ends_on: DayKey;
  capacity: number;
  readers: number;
  typical_page: number | null;
  joined: boolean;
}

export interface Station {
  id: string;
  page: number;
  title: string;
  question: string | null;
  unlocked: boolean;
}

export const readersLabel = (n: number) => (n ? countLabel(n, 'قارئ واحد', 'قارئين', 'قرّاء', 'قارئ') : 'كن أول قارئ');

export function whenLabel(startsOn: DayKey, today: DayKey): string {
  const left = daysBetween(today, startsOn);
  if (left > 6) return `تبدأ ${shortDate(startsOn)}`;
  if (left > 1) return `تبدأ ${dayName(startsOn)}`;
  if (left === 1) return 'تبدأ بكرة';
  if (left === 0) return 'تبدأ اليوم';
  if (left === -1) return 'بدأت أمس';
  return `بدأت قبل ${countLabel(-left, 'يوم', 'يومين', 'أيام', 'يوم')}`;
}

type BookLike = { id: string; title: string; isbn?: string };

/** The same book can come from the catalog, Google Books or typed by hand, so ids alone are not enough. */
export function isCircleFor(c: Circle, b: BookLike): boolean {
  return c.book_id === b.id || (!!c.isbn && c.isbn === b.isbn) || normalizeArabic(c.title) === normalizeArabic(b.title);
}

export interface CircleGroups { mine: Circle[]; running: Circle[]; soon: Circle[] }

/** On your books first, then the ones already running, then the ones starting later. */
export function groupCircles(circles: Circle[], myBooks: BookLike[], today: DayKey): CircleGroups {
  const g: CircleGroups = { mine: [], running: [], soon: [] };
  for (const c of circles) {
    if (myBooks.some((b) => isCircleFor(c, b))) g.mine.push(c);
    else (c.starts_on <= today ? g.running : g.soon).push(c);
  }
  return g;
}
