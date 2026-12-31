import type { DayKey } from '@/domain/dates';
import type { ThemeName } from '@/theme/tokens';

export interface Book {
  id: string;
  title: string;
  author: string;
  pages: number;
  cover: string;
  ink: string;
  isbn?: string;
}

export type ShelfStatus = 'reading' | 'paused' | 'done';

export interface ShelfEntry {
  bookId: string;
  status: ShelfStatus;
  page: number;
  /** Page count of the reader's own edition. */
  pages: number;
  chapter?: string;
  startedAt: DayKey;
  pausedAt?: DayKey;
  finishedAt?: DayKey;
  rating?: number;
  review?: string;
  /** The year whose plan this book is in. */
  planYear?: number;
  /** Last change (ms). Lets a later account sync keep the newest copy. */
  updatedAt: number;
}

export interface Session {
  id: string;
  bookId: string;
  day: DayKey;
  minutes: number;
  fromPage: number;
  toPage: number;
  countedPages: number;
  timed: boolean;
  boosted: boolean;
  /** When it was logged (ms). */
  createdAt: number;
}

export type Visibility = 'circle' | 'profile' | 'private';

export interface Faida {
  id: string;
  bookId: string;
  sessionId?: string;
  page: number;
  text: string;
  photoUri?: string;
  visibility: Visibility;
  createdAt: number;
}

export type Privacy = 'friends' | 'circle' | 'me';

export interface Profile {
  name: string;
  weeklyDays: number;
  sessionMinutes: number;
  yearGoal: number;
  /** The year the reader set `yearGoal` for. Null until they plan one. */
  goalYear: number | null;
  privacy: Privacy;
  theme: ThemeName | 'system';
  reminder: string | null;
  onboarded: boolean;
  joinedAt: DayKey;
  /** Last change (ms). */
  updatedAt: number;
}

export interface ActiveSession {
  bookId: string;
  startedAt: number;
  pausedAt: number | null;
  pausedMs: number;
  /** This session's own goal. Starts as the reader's usual one, which changing it leaves alone. */
  goalMinutes: number;
}
