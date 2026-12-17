import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { dayKey } from '@/domain/dates';
import { RETURNER_GAP, RETURNER_SESSIONS, sessionPoints } from '@/domain/points';
import { checkSession } from '@/domain/session';
import { computeStreak } from '@/domain/streak';
import { CATALOG, coverFor } from './catalog';
import { deleteAllPhotos, deletePhoto } from './photos';
import type { ActiveSession, Book, Faida, Profile, Session, ShelfEntry, Visibility } from './types';

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export interface LogInput {
  bookId: string;
  minutes: number;
  toPage: number;
  timed: boolean;
  notes: { page: number; text: string; photoUri?: string; visibility: Visibility }[];
}

export interface LogResult {
  sessionId: string;
  bookId: string;
  fromPage: number;
  toPage: number;
  gain: number;
  counted: number;
  overCap: boolean;
  boosted: boolean;
  points: number;
  faidaIds: string[];
  finished: boolean;
}

interface State {
  profile: Profile;
  books: Record<string, Book>;
  shelf: Record<string, ShelfEntry>;
  currentBookId: string | null;
  sessions: Session[];
  faidas: Faida[];
  active: ActiveSession | null;
  returnerBoostLeft: number;
  dismissed: string[];
  lastResult: LogResult | null;

  setProfile: (p: Partial<Profile>) => void;
  completeOnboarding: (bookIds: string[], weeklyDays: number, sessionMinutes: number) => void;
  addBook: (b: Omit<Book, 'id' | 'cover' | 'ink'> & Partial<Pick<Book, 'id' | 'cover' | 'ink'>>, editionPages?: number) => string;
  setCurrent: (bookId: string) => void;
  startSession: (bookId: string) => void;
  togglePause: () => void;
  cancelSession: () => void;
  logSession: (input: LogInput) => LogResult;
  pauseBook: (bookId: string) => void;
  resumeBook: (bookId: string) => void;
  finishBook: (bookId: string, rating: number, review: string) => void;
  removeFaida: (id: string) => void;
  dismiss: (key: string) => void;
  reset: () => void;
}

const initial = () => ({
  profile: {
    name: '', weeklyDays: 5, sessionMinutes: 20, yearGoal: 12, privacy: 'friends' as const,
    theme: 'night' as const, reminder: null, onboarded: false, joinedAt: dayKey(),
  },
  books: {} as Record<string, Book>,
  shelf: {} as Record<string, ShelfEntry>,
  currentBookId: null as string | null,
  sessions: [] as Session[],
  faidas: [] as Faida[],
  active: null as ActiveSession | null,
  returnerBoostLeft: 0,
  dismissed: [] as string[],
  lastResult: null as LogResult | null,
});

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initial(),

      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),

      completeOnboarding: (bookIds, weeklyDays, sessionMinutes) => {
        const today = dayKey();
        const books = { ...get().books };
        const shelf = { ...get().shelf };
        for (const id of bookIds) {
          const b = CATALOG.find((c) => c.id === id) ?? books[id];
          if (!b) continue;
          books[id] = b;
          shelf[id] ??= { bookId: id, status: 'reading', page: 0, pages: b.pages, startedAt: today };
        }
        set((s) => ({
          books, shelf, currentBookId: bookIds[0] ?? s.currentBookId,
          profile: { ...s.profile, weeklyDays, sessionMinutes, onboarded: true, joinedAt: today },
        }));
      },

      addBook: (b, editionPages) => {
        const id = b.id ?? `u-${uid()}`;
        const [cover, ink] = b.cover && b.ink ? [b.cover, b.ink] : coverFor(b.title);
        const book: Book = { ...b, id, cover, ink };
        const pages = editionPages ?? b.pages;
        set((s) => ({
          books: { ...s.books, [id]: book },
          shelf: s.shelf[id] && s.shelf[id].status !== 'done'
            ? { ...s.shelf, [id]: { ...s.shelf[id], status: 'reading', pages } }
            : { ...s.shelf, [id]: { bookId: id, status: 'reading', page: 0, pages, startedAt: dayKey() } },
          currentBookId: id,
        }));
        return id;
      },

      setCurrent: (bookId) => set({ currentBookId: bookId }),

      startSession: (bookId) => set({ active: { bookId, startedAt: Date.now(), pausedAt: null, pausedMs: 0 }, currentBookId: bookId }),

      togglePause: () => set((s) => {
        if (!s.active) return {};
        const now = Date.now();
        return s.active.pausedAt
          ? { active: { ...s.active, pausedAt: null, pausedMs: s.active.pausedMs + (now - s.active.pausedAt) } }
          : { active: { ...s.active, pausedAt: now } };
      }),

      cancelSession: () => set({ active: null }),

      logSession: ({ bookId, minutes, toPage, timed, notes }) => {
        const s = get();
        const entry = s.shelf[bookId];
        const today = dayKey();
        const fromPage = entry?.page ?? 0;
        const check = checkSession({ fromPage, toPage, minutes, totalPages: entry?.pages ?? toPage });

        // A reader coming back after a long gap gets ×1.5 pages for their next sessions.
        const streak = computeStreak(s.sessions.map((x) => x.day), today);
        let boostLeft = s.returnerBoostLeft;
        if (streak.daysAway != null && streak.daysAway >= RETURNER_GAP) boostLeft = RETURNER_SESSIONS;
        const boosted = boostLeft > 0;

        const sessionId = uid();
        const faidas: Faida[] = notes
          .filter((n) => n.text.trim())
          .map((n) => ({
            id: uid(), bookId, sessionId, page: Math.min(toPage, Math.max(fromPage + 1, n.page || toPage)),
            text: n.text.trim(), photoUri: n.photoUri, visibility: n.visibility, createdAt: Date.now(),
          }));
        const session: Session = {
          id: sessionId, bookId, day: today, minutes, fromPage, toPage, countedPages: check.countable, timed, boosted,
        };
        const finished = !!entry && toPage >= entry.pages;
        const result: LogResult = {
          sessionId, bookId, fromPage, toPage, gain: check.gain, counted: check.countable, overCap: check.overCap,
          boosted, points: sessionPoints({ countablePages: check.countable, faidas: faidas.length, returnerBoost: boosted }),
          faidaIds: faidas.map((f) => f.id), finished,
        };
        set({
          sessions: [...s.sessions, session],
          faidas: [...faidas, ...s.faidas],
          shelf: entry ? { ...s.shelf, [bookId]: { ...entry, page: toPage, status: 'reading' } } : s.shelf,
          active: null,
          returnerBoostLeft: boosted ? boostLeft - 1 : 0,
          lastResult: result,
        });
        return result;
      },

      pauseBook: (bookId) => set((s) => {
        const shelf = { ...s.shelf, [bookId]: { ...s.shelf[bookId], status: 'paused' as const, pausedAt: dayKey() } };
        const next = Object.values(shelf).find((e) => e.status === 'reading');
        return { shelf, currentBookId: s.currentBookId === bookId ? next?.bookId ?? null : s.currentBookId };
      }),

      resumeBook: (bookId) => set((s) => ({
        shelf: { ...s.shelf, [bookId]: { ...s.shelf[bookId], status: 'reading', pausedAt: undefined } },
        currentBookId: bookId,
      })),

      finishBook: (bookId, rating, review) => set((s) => {
        const e = s.shelf[bookId];
        const shelf = { ...s.shelf, [bookId]: { ...e, status: 'done' as const, page: e.pages, finishedAt: dayKey(), rating, review } };
        const next = Object.values(shelf).find((x) => x.status === 'reading');
        return { shelf, currentBookId: s.currentBookId === bookId ? next?.bookId ?? null : s.currentBookId };
      }),

      removeFaida: (id) => {
        deletePhoto(get().faidas.find((f) => f.id === id)?.photoUri);
        set((s) => ({ faidas: s.faidas.filter((f) => f.id !== id) }));
      },
      dismiss: (key) => set((s) => ({ dismissed: [...s.dismissed, key] })),
      reset: () => { deleteAllPhotos(); set(initial()); },
    }),
    {
      name: 'tadabbar',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ lastResult, ...rest }) => rest,
    },
  ),
);

export const pct = (e: ShelfEntry) => (e.pages ? Math.min(100, Math.round((e.page / e.pages) * 100)) : 0);
