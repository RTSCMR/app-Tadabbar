import type { Book, Faida, Profile, Session, ShelfEntry } from '@/data/types';

/** What the phone keeps that belongs in the account. Everything else is about this phone only. */
export interface Reading {
  profile: Profile;
  books: Record<string, Book>;
  shelf: Record<string, ShelfEntry>;
  sessions: Session[];
  faidas: Faida[];
  /** Notes deleted on this phone. The account has to forget them too. */
  deletedFaidas: string[];
}

export type Settings = Pick<Profile, 'name' | 'weeklyDays' | 'sessionMinutes' | 'yearGoal' | 'goalYear' | 'joinedAt' | 'updatedAt'>;

export interface Account {
  settings: Settings | null;
  shelf: { book: Book; entry: ShelfEntry }[];
  sessions: Session[];
  faidas: Omit<Faida, 'photoUri'>[];
  deletedFaidas: string[];
}

const settingsOf = ({ name, weeklyDays, sessionMinutes, yearGoal, goalYear, joinedAt, updatedAt }: Profile): Settings =>
  ({ name, weeklyDays, sessionMinutes, yearGoal, goalYear, joinedAt, updatedAt });

/**
 * Brings a phone and an account together without losing anything from either.
 * Sessions and notes are added up. For a book and for the settings, the newest copy wins.
 * `first` is the first time this phone meets the account: its settings came from the welcome
 * screens a minute ago, so the account's own are kept.
 */
export function mergeReading(phone: Reading, account: Account, first: boolean): { phone: Reading; push: Account } {
  const push: Account = { settings: null, shelf: [], sessions: [], faidas: [], deletedFaidas: [] };

  const theirs = account.settings;
  let profile = phone.profile;
  if (theirs && (first || theirs.updatedAt > profile.updatedAt)) profile = { ...profile, ...theirs };
  if (theirs && phone.profile.joinedAt < profile.joinedAt) profile = { ...profile, joinedAt: phone.profile.joinedAt, updatedAt: profile.updatedAt + 1 };
  // A plan made on this phone before signing in is not lost to an account that has none for that year.
  const { yearGoal, goalYear } = phone.profile;
  if (first && theirs && (goalYear ?? 0) > (theirs.goalYear ?? 0)) profile = { ...profile, yearGoal, goalYear, updatedAt: profile.updatedAt + 1 };
  if (!theirs || profile.updatedAt > theirs.updatedAt) push.settings = settingsOf(profile);

  const books = { ...phone.books };
  const shelf = { ...phone.shelf };
  const known = new Map(account.shelf.map((x) => [x.entry.bookId, x]));
  for (const { book, entry } of account.shelf) {
    const mine = shelf[entry.bookId];
    if (!mine || entry.updatedAt > mine.updatedAt) {
      books[entry.bookId] = book;
      shelf[entry.bookId] = entry;
    }
  }
  for (const entry of Object.values(phone.shelf)) {
    const there = known.get(entry.bookId);
    const book = phone.books[entry.bookId];
    if (book && (!there || entry.updatedAt > there.entry.updatedAt)) push.shelf.push({ book, entry });
  }

  const inAccount = new Set(account.sessions.map((s) => s.id));
  const onPhone = new Set(phone.sessions.map((s) => s.id));
  push.sessions = phone.sessions.filter((s) => !inAccount.has(s.id));
  const newSessions = account.sessions.filter((s) => !onPhone.has(s.id));
  const sessions = newSessions.length ? [...phone.sessions, ...newSessions].sort((a, b) => a.createdAt - b.createdAt) : phone.sessions;

  const gone = new Set([...account.deletedFaidas, ...phone.deletedFaidas]);
  const accountNotes = new Set(account.faidas.map((f) => f.id));
  const phoneNotes = new Set(phone.faidas.map((f) => f.id));
  push.faidas = phone.faidas.filter((f) => !gone.has(f.id) && !accountNotes.has(f.id)).map(({ photoUri: _, ...f }) => f);
  push.deletedFaidas = phone.deletedFaidas.filter((id) => accountNotes.has(id));
  const faidas = [...phone.faidas, ...account.faidas.filter((f) => !phoneNotes.has(f.id))]
    .filter((f) => !gone.has(f.id)).sort((a, b) => b.createdAt - a.createdAt);

  return { phone: { profile, books, shelf, sessions, faidas, deletedFaidas: phone.deletedFaidas }, push };
}

export const nothingToPush = (p: Account) =>
  !p.settings && !p.shelf.length && !p.sessions.length && !p.faidas.length && !p.deletedFaidas.length;
