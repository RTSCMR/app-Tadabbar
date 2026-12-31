import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { dayKey } from '@/domain/dates';
import { notStarted, When } from '@/domain/plan';
import { RETURNER_GAP, RETURNER_SESSIONS, sessionPoints } from '@/domain/points';
import { checkSession } from '@/domain/session';
import { computeStreak } from '@/domain/streak';
import { CATALOG, coverFor } from './catalog';
import { migrateStore, STORE_VERSION } from './migrate';
import { deleteAllPhotos, deletePhoto } from './photos';
import type { ActiveSession, Book, Faida, Profile, Session, ShelfEntry, Visibility } from './types';

/** Unique on its own (time + 64 random bits), so records can later be uploaded to an account as they are. */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);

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
  /** Notes deleted here, so a sync deletes them from the account too. */
  deletedFaidas: string[];
  /** The account this phone's reading belongs to. Stays after signing out, so two accounts never mix. */
  ownerId: string | null;
  /** When this phone's reader agreed to the terms of use. Asked before their first reply in a circle. */
  termsAcceptedAt: number | null;
  /** Code of an invitation opened before the welcome was finished. Waits on Today. */
  pendingInvite: string | null;
  lastResult: LogResult | null;

  setProfile: (p: Partial<Profile>) => void;
  completeOnboarding: (bookIds: string[], weeklyDays: number, sessionMinutes: number, extra?: Record<string, Book>) => void;
  addBook: (b: Omit<Book, 'id' | 'cover' | 'ink'> & Partial<Pick<Book, 'id' | 'cover' | 'ink'>>, editionPages?: number, when?: When, planYear?: number) => string;
  /** Reading now, in the plan of `year`, or some day. A book already begun keeps its page. */
  setWhen: (bookId: string, when: When, year: number) => void;
  setCurrent: (bookId: string) => void;
  startSession: (bookId: string) => void;
  togglePause: () => void;
  /** Unlike togglePause, these two are safe to call twice. */
  pauseSession: () => void;
  resumeSession: () => void;
  setSessionGoal: (minutes: number) => void;
  cancelSession: () => void;
  logSession: (input: LogInput) => LogResult;
  pauseBook: (bookId: string) => void;
  resumeBook: (bookId: string) => void;
  finishBook: (bookId: string, rating: number, review: string) => void;
  removeFaida: (id: string) => void;
  /** The reader shared this note in a circle. */
  markShared: (id: string) => void;
  dismiss: (key: string) => void;
  acceptTerms: () => void;
  setPendingInvite: (code: string | null) => void;
  reset: () => void;
}

const initial = () => ({
  profile: {
    name: '', weeklyDays: 5, sessionMinutes: 20, yearGoal: 12, goalYear: null, privacy: 'friends' as const,
    theme: 'night' as const, reminder: null, onboarded: false, joinedAt: dayKey(), updatedAt: Date.now(),
  },
  books: {} as Record<string, Book>,
  shelf: {} as Record<string, ShelfEntry>,
  currentBookId: null as string | null,
  sessions: [] as Session[],
  faidas: [] as Faida[],
  active: null as ActiveSession | null,
  returnerBoostLeft: 0,
  dismissed: [] as string[],
  deletedFaidas: [] as string[],
  ownerId: null as string | null,
  termsAcceptedAt: null as number | null,
  pendingInvite: null as string | null,
  lastResult: null as LogResult | null,
});

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initial(),

      acceptTerms: () => set({ termsAcceptedAt: Date.now() }),

      setPendingInvite: (code) => set({ pendingInvite: code }),

      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p, updatedAt: Date.now() } })),

      completeOnboarding: (bookIds, weeklyDays, sessionMinutes, extra = {}) => {
        const today = dayKey();
        const now = Date.now();
        const books = { ...get().books };
        const shelf = { ...get().shelf };
        for (const id of bookIds) {
          const b = CATALOG.find((c) => c.id === id) ?? extra[id] ?? books[id];
          if (!b) continue;
          books[id] = b;
          shelf[id] ??= { bookId: id, status: 'reading', page: 0, pages: b.pages, startedAt: today, updatedAt: now };
        }
        set((s) => ({
          books, shelf, currentBookId: bookIds[0] ?? s.currentBookId,
          profile: { ...s.profile, weeklyDays, sessionMinutes, onboarded: true, joinedAt: today, updatedAt: now },
        }));
      },

      addBook: (b, editionPages, when = 'now', planYear) => {
        const id = b.id ?? `u-${uid()}`;
        const [cover, ink] = b.cover && b.ink ? [b.cover, b.ink] : coverFor(b.title);
        const book: Book = { ...b, id, cover, ink };
        const pages = editionPages ?? b.pages;
        const now = Date.now();
        const fresh: ShelfEntry = { bookId: id, status: 'paused', page: 0, pages, startedAt: dayKey(), updatedAt: now };
        set((s) => {
          const old = s.shelf[id];
          const entry = old && old.status !== 'done' ? { ...old, pages, updatedAt: now } : fresh;
          return {
            books: { ...s.books, [id]: book },
            shelf: { ...s.shelf, [id]: when === 'now' ? { ...entry, status: 'reading' } : when === 'plan' ? { ...entry, planYear } : entry },
            currentBookId: when === 'now' ? id : s.currentBookId,
          };
        });
        return id;
      },

      setWhen: (bookId, when, year) => {
        if (when === 'now') { get().resumeBook(bookId); return; }
        set((s) => {
          const e = s.shelf[bookId];
          const status = e.status === 'reading' && !e.page ? 'paused' as const : e.status;
          const shelf = { ...s.shelf, [bookId]: { ...e, status, planYear: when === 'plan' ? year : undefined, updatedAt: Date.now() } };
          const next = Object.values(shelf).find((x) => x.status === 'reading');
          return { shelf, currentBookId: s.currentBookId === bookId && status !== 'reading' ? next?.bookId ?? null : s.currentBookId };
        });
      },

      setCurrent: (bookId) => set({ currentBookId: bookId }),

      startSession: (bookId) => set((s) => ({
        active: { bookId, startedAt: Date.now(), pausedAt: null, pausedMs: 0, goalMinutes: s.profile.sessionMinutes }, currentBookId: bookId,
      })),

      togglePause: () => (get().active?.pausedAt ? get().resumeSession() : get().pauseSession()),

      pauseSession: () => set((s) => (s.active && !s.active.pausedAt ? { active: { ...s.active, pausedAt: Date.now() } } : {})),

      resumeSession: () => set((s) => (s.active?.pausedAt
        ? { active: { ...s.active, pausedAt: null, pausedMs: s.active.pausedMs + (Date.now() - s.active.pausedAt) } }
        : {})),

      setSessionGoal: (goalMinutes) => set((s) => (s.active ? { active: { ...s.active, goalMinutes } } : {})),

      cancelSession: () => set({ active: null }),

      logSession: ({ bookId, minutes, toPage, timed, notes }) => {
        const s = get();
        const entry = s.shelf[bookId];
        const today = dayKey();
        const now = Date.now();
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
            text: n.text.trim(), photoUri: n.photoUri, visibility: n.visibility, createdAt: now,
          }));
        const session: Session = {
          id: sessionId, bookId, day: today, minutes, fromPage, toPage, countedPages: check.countable, timed, boosted, createdAt: now,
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
          shelf: entry ? { ...s.shelf, [bookId]: { ...entry, page: toPage, status: 'reading', updatedAt: now } } : s.shelf,
          // Logging by hand leaves an open timed session where it is.
          active: timed ? null : s.active,
          returnerBoostLeft: boosted ? boostLeft - 1 : 0,
          lastResult: result,
        });
        return result;
      },

      pauseBook: (bookId) => set((s) => {
        const shelf = { ...s.shelf, [bookId]: { ...s.shelf[bookId], status: 'paused' as const, pausedAt: dayKey(), updatedAt: Date.now() } };
        const next = Object.values(shelf).find((e) => e.status === 'reading');
        return { shelf, currentBookId: s.currentBookId === bookId ? next?.bookId ?? null : s.currentBookId };
      }),

      resumeBook: (bookId) => set((s) => ({
        shelf: {
          ...s.shelf,
          [bookId]: {
            ...s.shelf[bookId], status: 'reading', pausedAt: undefined, updatedAt: Date.now(),
            // A book that was waiting starts today, not the day it was added.
            ...(notStarted(s.shelf[bookId]) ? { startedAt: dayKey() } : null),
          },
        },
        currentBookId: bookId,
      })),

      finishBook: (bookId, rating, review) => set((s) => {
        const e = s.shelf[bookId];
        const shelf = { ...s.shelf, [bookId]: { ...e, status: 'done' as const, page: e.pages, finishedAt: dayKey(), rating, review, updatedAt: Date.now() } };
        const next = Object.values(shelf).find((x) => x.status === 'reading');
        return { shelf, currentBookId: s.currentBookId === bookId ? next?.bookId ?? null : s.currentBookId };
      }),

      removeFaida: (id) => {
        deletePhoto(get().faidas.find((f) => f.id === id)?.photoUri);
        set((s) => ({ faidas: s.faidas.filter((f) => f.id !== id), deletedFaidas: [...s.deletedFaidas, id] }));
      },
      markShared: (id) => set((s) => ({ faidas: s.faidas.map((f) => (f.id === id ? { ...f, visibility: 'circle' as const } : f)) })),
      dismiss: (key) => set((s) => ({ dismissed: [...s.dismissed, key] })),
      reset: () => { deleteAllPhotos(); set(initial()); },
    }),
    {
      name: 'tadabbar',
      version: STORE_VERSION,
      migrate: migrateStore,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ lastResult, ...rest }) => rest,
    },
  ),
);

export const pct = (e: ShelfEntry) => (e.pages ? Math.min(100, Math.round((e.page / e.pages) * 100)) : 0);
