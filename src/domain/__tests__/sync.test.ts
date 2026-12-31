import type { Book, Faida, Session, ShelfEntry } from '@/data/types';
import { Account, mergeReading, nothingToPush, Reading } from '../sync';

const book = (id: string): Book => ({ id, title: id, author: '', pages: 100, cover: '#000000', ink: '#ffffff' });
const entry = (bookId: string, page: number, updatedAt: number): ShelfEntry => ({ bookId, status: 'reading', page, pages: 100, startedAt: '2026-12-01', updatedAt });
const session = (id: string, createdAt: number): Session => ({ id, bookId: 'a', day: '2026-12-01', minutes: 10, fromPage: 0, toPage: 5, countedPages: 5, timed: true, boosted: false, createdAt });
const note = (id: string, createdAt: number, photoUri?: string): Faida => ({ id, bookId: 'a', page: 1, text: id, visibility: 'private', createdAt, photoUri });

const phone = (p: Partial<Reading> = {}): Reading => ({
  profile: { name: 'قارئ', weeklyDays: 4, sessionMinutes: 20, yearGoal: 12, goalYear: null, privacy: 'friends', theme: 'day', reminder: null, onboarded: true, joinedAt: '2026-12-20', updatedAt: 100 },
  books: {}, shelf: {}, sessions: [], faidas: [], deletedFaidas: [], ...p,
});
const account = (a: Partial<Account> = {}): Account => ({ settings: null, shelf: [], sessions: [], faidas: [], deletedFaidas: [], ...a });
const settings = { name: 'ريان', weeklyDays: 5, sessionMinutes: 30, yearGoal: 20, goalYear: null, joinedAt: '2026-11-01', updatedAt: 50 };

/** The account after the phone's changes reach it. */
const after = (a: Account, p: Account): Account => ({
  settings: p.settings ?? a.settings,
  shelf: [...a.shelf.filter((x) => !p.shelf.some((y) => y.entry.bookId === x.entry.bookId)), ...p.shelf],
  sessions: [...a.sessions, ...p.sessions],
  faidas: [...a.faidas.filter((f) => !p.deletedFaidas.includes(f.id)), ...p.faidas],
  deletedFaidas: [...a.deletedFaidas, ...p.deletedFaidas],
});

describe('mergeReading', () => {
  it('sends everything to a new account', () => {
    const p = phone({ books: { a: book('a') }, shelf: { a: entry('a', 10, 5) }, sessions: [session('s1', 1)], faidas: [note('n1', 1, 'local:x.jpg')] });
    const r = mergeReading(p, account(), true);
    expect(r.phone).toEqual(p);
    expect(r.push.settings?.name).toBe('قارئ');
    expect(r.push.shelf).toHaveLength(1);
    expect(r.push.sessions).toHaveLength(1);
    expect(r.push.faidas).toEqual([{ ...note('n1', 1), photoUri: undefined }].map(({ photoUri: _, ...f }) => f));
  });

  it('brings everything to a new phone, and keeps the account settings and the phone theme', () => {
    const a = account({ settings, shelf: [{ book: book('a'), entry: entry('a', 40, 9) }], sessions: [session('s1', 1)], faidas: [note('n1', 1)] });
    const r = mergeReading(phone(), a, true);
    expect(r.phone.profile).toMatchObject({ name: 'ريان', yearGoal: 20, joinedAt: '2026-11-01', theme: 'day', onboarded: true });
    expect(r.phone.shelf.a.page).toBe(40);
    expect(r.phone.sessions).toHaveLength(1);
    expect(r.phone.faidas).toHaveLength(1);
    expect(nothingToPush(r.push)).toBe(true);
  });

  it('keeps a plan made before signing in, unless the account has one for that year', () => {
    const planner = phone({ profile: { ...phone().profile, yearGoal: 24, goalYear: 2027 } });
    const r = mergeReading(planner, account({ settings }), true);
    expect(r.phone.profile).toMatchObject({ name: 'ريان', yearGoal: 24, goalYear: 2027 });
    expect(r.push.settings).toMatchObject({ yearGoal: 24, goalYear: 2027 });
    const theirs = mergeReading(planner, account({ settings: { ...settings, yearGoal: 6, goalYear: 2027 } }), true);
    expect(theirs.phone.profile).toMatchObject({ yearGoal: 6, goalYear: 2027 });
  });

  it('keeps the newest page of a book from either side', () => {
    const a = account({ settings, shelf: [{ book: book('a'), entry: entry('a', 40, 9) }, { book: book('b'), entry: entry('b', 7, 2) }] });
    const r = mergeReading(phone({ books: { a: book('a'), b: book('b') }, shelf: { a: entry('a', 10, 5), b: entry('b', 8, 3) } }), a, false);
    expect([r.phone.shelf.a.page, r.phone.shelf.b.page]).toEqual([40, 8]);
    expect(r.push.shelf.map((x) => x.entry.bookId)).toEqual(['b']);
  });

  it('adds up sessions in order, without doubles', () => {
    const r = mergeReading(phone({ sessions: [session('s1', 1), session('s3', 3)] }), account({ sessions: [session('s1', 1), session('s2', 2)] }), false);
    expect(r.phone.sessions.map((s) => s.id)).toEqual(['s1', 's2', 's3']);
    expect(r.push.sessions.map((s) => s.id)).toEqual(['s3']);
  });

  it('deletes a note everywhere, whichever side deleted it', () => {
    const r = mergeReading(
      phone({ faidas: [note('n1', 1), note('n3', 3, 'local:p.jpg')], deletedFaidas: ['n2'] }),
      account({ faidas: [note('n2', 2), note('n3', 3)], deletedFaidas: ['n1'] }), false,
    );
    expect(r.phone.faidas).toEqual([note('n3', 3, 'local:p.jpg')]);
    expect(r.push.deletedFaidas).toEqual(['n2']);
    expect(r.push.faidas).toEqual([]);
  });

  it('sends a changed goal after the first meeting', () => {
    expect(mergeReading(phone(), account({ settings }), false).push.settings?.weeklyDays).toBe(4);
  });

  it('settles: a second sync has nothing to do', () => {
    const p = phone({ books: { a: book('a') }, shelf: { a: entry('a', 10, 5) }, sessions: [session('s1', 1)], faidas: [note('n1', 1)], deletedFaidas: ['n2'], profile: { ...phone().profile, joinedAt: '2026-10-01' } });
    const a = account({ settings, sessions: [session('s2', 2)], faidas: [note('n2', 2)] });
    const one = mergeReading(p, a, true);
    const two = mergeReading(one.phone, after(a, one.push), false);
    expect(two.phone).toEqual(one.phone);
    expect(nothingToPush(two.push)).toBe(true);
  });
});
