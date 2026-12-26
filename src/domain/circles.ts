import { countLabel, foldDigits, normalizeArabic } from './arabic';
import { dayKey, DayKey, dayName, daysBetween, shortDate } from './dates';

/** A circle as the server lists it (app_circles in supabase/migrations). */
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
  /** Set for a private circle: what its link carries, and the only way in. */
  invite_code: string | null;
  /** Who started a private circle. Null once their account is gone. */
  owner_name: string | null;
}

/**
 * The code as the server keeps it. A friend may type it by hand, so letters it never uses are read
 * as the digits they look like. Empty when it cannot be a code.
 */
export function cleanInviteCode(text: string): string {
  const code = foldDigits(text).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return /^[0-9A-HJKMNP-TV-Z]{8}$/.test(code) ? code : '';
}

export interface Station {
  id: string;
  page: number;
  title: string;
  question: string | null;
  unlocked: boolean;
  /** Members who got here, and what they wrote. Null for people outside the circle. */
  reached: number | null;
  replies: number | null;
}

/** The first station still ahead of the reader, and the pages left to it. Needs their page in the circle's edition. */
export function nextStation(stations: Station[], page: number | undefined): { id: string; left: number } | null {
  const next = stations.filter((s) => !s.unlocked).sort((a, b) => a.page - b.page)[0];
  // A page past a closed station is one the station list has not caught up with yet.
  return next && page !== undefined && page < next.page ? { id: next.id, left: next.page - page } : null;
}

/** One line of a circle's ranking (circle_ranking on the server, which works the points out). */
export interface Standing {
  user_id: string;
  /** Empty for a reader without a name, or one you blocked. */
  name: string;
  page: number;
  replies: number;
  points: number;
  rank: number;
  is_me: boolean;
}

export interface Reply {
  id: string;
  user_id: string;
  name: string;
  text: string;
  created_at: string;
  agrees: number;
  agreed: boolean;
  is_me: boolean;
  /** Open discussions only: the writer said it gives the book away, and is ahead of you. */
  covered?: boolean;
}

/** An open discussion as the circle page lists it (circle_topics on the server). */
export interface Topic extends Reply {
  replies: number;
  last_at: string;
}

/** A note a reader shared after a session (circle_notes on the server). `covered` until you reach its page. */
export interface ReaderNote extends Reply {
  page: number;
  replies: number;
}

export const readerName = (r: { name: string; is_me: boolean }) => (r.is_me ? 'أنت' : r.name || 'قارئ');

export const pointsLabel = (n: number) => (n ? countLabel(n, 'نقطة', 'نقطتين', 'نقاط', 'نقطة') : '0 نقطة');
export const repliesLabel = (n: number) => countLabel(n, 'رد واحد', 'ردين', 'ردود', 'رد');
export const pagesLabel = (n: number) => countLabel(n, 'صفحة', 'صفحتين', 'صفحات', 'صفحة');

/** What to aim for next: the reader just above you. */
export function chaseLabel(list: Standing[]): string {
  const me = list.find((s) => s.is_me);
  if (!me || list.length < 2) return '';
  const ahead = list.filter((s) => s.points > me.points).at(-1);
  if (ahead) return `${ahead.name || 'قارئ'} قدّامك بـ${pointsLabel(ahead.points - me.points)}`;
  return list.some((s) => !s.is_me && s.points === me.points) ? 'متعادلين في الصدارة' : 'أنت في الصدارة';
}

/** The top of the ranking, and always you. */
export function shortRanking(list: Standing[], top: number): Standing[] {
  return list.filter((s, i) => i < top || s.is_me);
}

export function agoLabel(iso: string, now: Date = new Date()): string {
  const at = new Date(iso);
  const mins = Math.floor((now.getTime() - at.getTime()) / 60_000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `قبل ${countLabel(mins, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة')}`;
  const days = daysBetween(dayKey(at), dayKey(now));
  if (days === 0) return `قبل ${countLabel(Math.floor(mins / 60), 'ساعة', 'ساعتين', 'ساعات', 'ساعة')}`;
  return days === 1 ? 'أمس' : shortDate(dayKey(at));
}

export function endsLabel(endsOn: DayKey, today: DayKey): string {
  const left = daysBetween(today, endsOn);
  return left <= 0 ? 'آخر يوم' : `باقي ${countLabel(left, 'يوم', 'يومين', 'أيام', 'يوم')}`;
}

export const hasEnded = (c: Circle, today: DayKey) => c.ends_on < today;

export const endedLabel = (endsOn: DayKey) => `انتهت ${shortDate(endsOn)}`;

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

/** The reader's circles: the ones still going, and the ones over for them, because the circle ended or they finished its book. */
export function splitJoined(circles: Circle[], finishedBooks: BookLike[], today: DayKey): { going: Circle[]; over: Circle[] } {
  const isOver = (c: Circle) => hasEnded(c, today) || (c.starts_on <= today && finishedBooks.some((b) => isCircleFor(c, b)));
  const joined = circles.filter((c) => c.joined);
  return { going: joined.filter((c) => !isOver(c)), over: joined.filter(isOver) };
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
