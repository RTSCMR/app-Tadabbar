import type { DayKey } from '@/domain/dates';
import { CATALOG, coverFor } from './catalog';

/**
 * Saved-data version. Bump it whenever the saved shape changes and add a step below,
 * so readers who update the app keep every book, page, session and note.
 *
 * v1 → v2: timestamps for a later account sync (session.createdAt, shelf.updatedAt, profile.updatedAt).
 * v2 → v3: books take the cover colours of the new design.
 * v3 → v4: a session in progress carries its own goal (active.goalMinutes).
 * v4 → v5: the yearly goal knows its year (profile.goalYear). shelf.planYear is optional and needs no step.
 */
export const STORE_VERSION = 5;

type Saved = Record<string, any>;

/** Noon of a day key, so a backfilled time never slips into the next or previous day. */
const noon = (day?: DayKey) => {
  if (!day) return 0;
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12).getTime();
};

export function migrateStore(persisted: unknown, version: number): Saved {
  const s: Saved = { ...((persisted as Saved) ?? {}) };

  if (version < 2) {
    const sessions: Saved[] = (s.sessions ?? []).map((x: Saved) => ({ ...x, createdAt: x.createdAt ?? noon(x.day) }));
    const lastSession: Record<string, number> = {};
    for (const x of sessions) lastSession[x.bookId] = Math.max(lastSession[x.bookId] ?? 0, x.createdAt);

    const shelf: Saved = {};
    for (const [id, e] of Object.entries<Saved>(s.shelf ?? {})) {
      shelf[id] = {
        ...e,
        updatedAt: e.updatedAt ?? Math.max(lastSession[id] ?? 0, noon(e.startedAt), noon(e.pausedAt), noon(e.finishedAt)),
      };
    }

    s.sessions = sessions;
    s.shelf = shelf;
    if (s.profile) s.profile = { ...s.profile, updatedAt: s.profile.updatedAt ?? Date.now() };
  }

  if (version < 3 && s.books) {
    s.books = Object.fromEntries(Object.entries<Saved>(s.books).map(([id, b]) => {
      const known = CATALOG.find((c) => c.id === id);
      const [cover, ink] = known ? [known.cover, known.ink] : coverFor(b.title);
      return [id, { ...b, cover, ink }];
    }));
  }

  if (version < 4 && s.active) {
    s.active = { ...s.active, goalMinutes: s.active.goalMinutes ?? s.profile?.sessionMinutes ?? 20 };
  }

  if (version < 5 && s.profile) {
    s.profile = { ...s.profile, goalYear: s.profile.goalYear ?? null };
  }

  return s;
}
