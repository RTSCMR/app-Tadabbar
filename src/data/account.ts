import type { AuthError, User } from '@supabase/supabase-js';
import * as Apple from 'expo-apple-authentication';
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';
import { Circle, isCircleFor } from '@/domain/circles';
import type { DayKey } from '@/domain/dates';
import { Account, mergeReading, nothingToPush } from '@/domain/sync';
import { CATALOG, coverFor } from './catalog';
import { loadCircles } from './circles';
import { deletePhoto } from './photos';
import { useStore } from './store';
import { supabase } from './supabase';
import type { Book, ShelfStatus } from './types';

interface AccountState {
  user: { id: string; email: string; /** Made with Sign in with Apple. */ apple: boolean } | null;
  syncing: boolean;
  /** The last sync did not get through. It is tried again on the next change, or when the app opens. */
  failed: boolean;
}
export const useAccount = create<AccountState>()(() => ({ user: null, syncing: false, failed: false }));

export type SignInError = 'badEmail' | 'badCode' | 'tooMany' | 'notOpen' | 'otherAccount' | 'offline' | 'failed';

const reason = (e: AuthError): SignInError => {
  if (e.name === 'AuthRetryableFetchError') return 'offline';
  switch (e.code) {
    case 'validation_failed': case 'email_address_invalid': return 'badEmail';
    case 'otp_expired': return 'badCode';
    case 'over_email_send_rate_limit': case 'over_request_rate_limit': return 'tooMany';
    // Until the project has its own mail server, codes only reach its team.
    case 'email_address_not_authorized': case 'signup_disabled': return 'notOpen';
    default: return 'failed';
  }
};

/** Emails a code. The same step signs up a new reader and signs in an old one. */
export async function sendCode(email: string): Promise<SignInError | null> {
  if (!supabase) return 'failed';
  const { error } = await supabase.auth.signInWithOtp({ email });
  return error ? reason(error) : null;
}

export async function verifyCode(email: string, token: string): Promise<SignInError | null> {
  if (!supabase) return 'failed';
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
  if (error || !data.user) return error ? reason(error) : 'failed';
  return arrive(data.user);
}

/** The iPhone's own sheet. In Expo Go it signs in to Expo's app, so the project has to accept that one too while testing. */
export async function signInWithApple(): Promise<SignInError | 'cancelled' | null> {
  if (!supabase) return 'failed';
  let credential: Apple.AppleAuthenticationCredential;
  try {
    credential = await Apple.signInAsync({ requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL] });
  } catch (e) {
    return (e as { code?: string }).code === 'ERR_REQUEST_CANCELED' ? 'cancelled' : 'failed';
  }
  if (!credential.identityToken) return 'failed';
  const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: credential.identityToken });
  if (error) return reason(error);
  // Apple gives the name the first time only.
  const given = credential.fullName?.givenName?.trim();
  if (given && !useStore.getState().profile.name) useStore.getState().setProfile({ name: given.slice(0, 24) });
  return arrive(data.user);
}

async function arrive(user: User): Promise<SignInError | null> {
  const { ownerId } = useStore.getState();
  if (ownerId && ownerId !== user.id) {
    await supabase?.auth.signOut({ scope: 'local' });
    return 'otherAccount';
  }
  enter(user);
  await sync();
  return null;
}

const enter = (u: User) => useAccount.setState({ user: { id: u.id, email: u.email ?? '', apple: !!u.app_metadata?.providers?.includes('apple') }, failed: false });

/** Leaves the reading on the phone. Signing back in picks up where it stopped. */
export async function signOut() {
  await supabase?.auth.signOut({ scope: 'local' });
  useAccount.setState({ user: null, failed: false });
  void loadCircles(true);
}

let deleting = false;

/** Asks Apple to forget the app, which it does only with a fresh approval from the reader. */
async function unlinkApple(): Promise<'cancelled' | boolean> {
  if (Platform.OS !== 'ios' || !(await Apple.isAvailableAsync())) return false;
  try {
    const { authorizationCode: code } = await Apple.signInAsync();
    const { data } = await supabase!.functions.invoke('revoke-apple', { body: { code } });
    return !!data?.revoked;
  } catch (e) {
    return (e as { code?: string }).code === 'ERR_REQUEST_CANCELED' ? 'cancelled' : false;
  }
}

/**
 * Removes the account and everything in it from the server. The reading on this phone stays.
 * 'stillLinked': it is gone, but Apple still lists the app and only the reader can remove it from there.
 */
export async function deleteAccount(): Promise<'deleted' | 'stillLinked' | 'cancelled' | 'failed'> {
  const { user } = useAccount.getState();
  if (!supabase || !user) return 'failed';
  deleting = true;
  try {
    const unlinked = user.apple ? await unlinkApple() : true;
    if (unlinked === 'cancelled') return 'cancelled';
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return 'failed';
    useStore.setState({ ownerId: null, deletedFaidas: [] });
    await signOut();
    return unlinked ? 'deleted' : 'stillLinked';
  } finally {
    deleting = false;
  }
}

/** Erases this phone. Signed in or not, the account itself is untouched. */
export async function erasePhone() {
  if (useAccount.getState().user) await signOut();
  useStore.getState().reset();
}

export type JoinError = 'full' | 'closed' | 'failed';

async function joinCircle(c: Circle, shelfBookId: string): Promise<JoinError | null> {
  if (!supabase) return 'failed';
  const { error } = c.invite_code
    ? await supabase.rpc('join_private_circle', { p_code: c.invite_code, p_shelf_book: shelfBookId })
    : await supabase.rpc('join_circle', { p_circle: c.id, p_shelf_book: shelfBookId });
  if (error) return error.message.includes('circle_full') ? 'full' : error.message.includes('circle_closed') ? 'closed' : 'failed';
  await loadCircles(true);
  return null;
}

/** Joins with the reader's own copy of the book, or adds the book to the library when they have none. */
export async function joinWithBook(c: Circle): Promise<JoinError | null> {
  const { shelf, books, addBook } = useStore.getState();
  const mine = Object.values(shelf).find((e) => books[e.bookId] && isCircleFor(c, books[e.bookId]));
  const e = await joinCircle(c, mine?.bookId ?? c.book_id);
  if (!e && !mine) {
    addBook({ id: c.book_id, title: c.title, author: c.author, pages: c.pages, cover: c.cover, ink: c.ink, isbn: c.isbn ?? undefined });
    void sync();
  }
  return e;
}

export type CreateError = 'tooMany' | 'failed';

/** Starts a private circle today on a book from the library, at the size of the reader's own copy. */
export async function createPrivateCircle(book: Book, pages: number, days: number): Promise<{ id: string } | { error: CreateError }> {
  if (!supabase) return { error: 'failed' };
  const { data, error } = await supabase.rpc('create_private_circle', {
    p: { shelf_book: book.id, title: book.title, author: book.author, pages, cover: book.cover, ink: book.ink, isbn: book.isbn ?? null, days },
  });
  if (error) return { error: error.message.includes('too_many_circles') ? 'tooMany' : 'failed' };
  await loadCircles(true);
  return { id: data as string };
}

export async function leaveCircle(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.rpc('leave_circle', { p_circle: id });
  if (error) return false;
  await loadCircles(true);
  return true;
}

// ---------------------------------------------------------------- sync

const PAGE = 1000;

/** Every row of one of the reader's tables. The server hands out at most a thousand at a time. */
async function all(table: 'shelf' | 'sessions' | 'notes', key: 'book_id' | 'id'): Promise<Record<string, any>[]> {
  const rows: Record<string, any>[] = [];
  for (;;) {
    const { data, error } = await supabase!.from(table).select('*').order(key).range(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

async function pull(): Promise<Account> {
  const [settings, shelf, sessions, notes] = await Promise.all([
    supabase!.from('reader_settings').select('*').maybeSingle(), all('shelf', 'book_id'), all('sessions', 'id'), all('notes', 'id'),
  ]);
  if (settings.error) throw settings.error;
  const s = settings.data;
  return {
    settings: s && {
      name: s.name, weeklyDays: s.weekly_days, sessionMinutes: s.session_minutes, yearGoal: s.year_goal, goalYear: s.goal_year ?? null,
      joinedAt: s.joined_on as DayKey, updatedAt: s.updated_ms,
    },
    shelf: shelf.map((r) => {
      const known = CATALOG.find((c) => c.id === r.book_id);
      const [cover, ink] = known ? [known.cover, known.ink] : coverFor(r.title);
      return {
        book: { id: r.book_id, title: r.title, author: r.author, pages: r.book_pages, cover, ink, ...(r.isbn ? { isbn: r.isbn } : null) },
        entry: {
          bookId: r.book_id, status: r.status as ShelfStatus, page: r.page, pages: r.pages, startedAt: r.started_on,
          pausedAt: r.paused_on ?? undefined, finishedAt: r.finished_on ?? undefined,
          rating: r.rating ?? undefined, review: r.review ?? undefined, planYear: r.plan_year ?? undefined, updatedAt: r.updated_ms,
        },
      };
    }),
    sessions: sessions.map((r) => ({
      id: r.id, bookId: r.book_id, day: r.day, minutes: r.minutes, fromPage: r.from_page, toPage: r.to_page,
      countedPages: r.counted_pages, timed: r.timed, boosted: r.boosted, createdAt: r.created_ms,
    })),
    faidas: notes.filter((r) => !r.deleted).map((r) => ({
      id: r.id, bookId: r.book_id, sessionId: r.session_id ?? undefined, page: r.page, text: r.text,
      visibility: 'private' as const, createdAt: r.created_ms,
    })),
    deletedFaidas: notes.filter((r) => r.deleted).map((r) => r.id),
  };
}

async function save(table: string, key: string, rows: object[]) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabase!.from(table).upsert(rows.slice(i, i + 500), { onConflict: key });
    if (error) throw error;
  }
}

async function push(user_id: string, p: Account) {
  const s = p.settings;
  await save('reader_settings', 'user_id', s ? [{
    user_id, name: s.name.slice(0, 60), weekly_days: s.weeklyDays, session_minutes: s.sessionMinutes, year_goal: s.yearGoal, goal_year: s.goalYear,
    joined_on: s.joinedAt, updated_ms: s.updatedAt,
  }] : []);
  await save('shelf', 'user_id,book_id', p.shelf.map(({ book: b, entry: e }) => ({
    user_id, book_id: e.bookId, title: b.title.slice(0, 500), author: b.author.slice(0, 500), isbn: b.isbn ?? null, book_pages: b.pages,
    status: e.status, page: e.page, pages: e.pages, started_on: e.startedAt, paused_on: e.pausedAt ?? null, finished_on: e.finishedAt ?? null,
    rating: e.rating ?? null, review: e.review?.slice(0, 20000) ?? null, plan_year: e.planYear ?? null, updated_ms: e.updatedAt,
  })));
  await save('sessions', 'user_id,id', p.sessions.map((x) => ({
    user_id, id: x.id, book_id: x.bookId, day: x.day, minutes: Math.min(x.minutes, 10000), from_page: x.fromPage, to_page: x.toPage,
    counted_pages: x.countedPages, timed: x.timed, boosted: x.boosted, created_ms: x.createdAt,
  })));
  await save('notes', 'user_id,id', p.faidas.map((f) => ({
    user_id, id: f.id, book_id: f.bookId, session_id: f.sessionId ?? null, page: f.page, text: f.text.slice(0, 20000), created_ms: f.createdAt,
  })));
  for (let i = 0; i < p.deletedFaidas.length; i += 100) {
    const { error } = await supabase!.from('notes').update({ deleted: true, text: '' }).in('id', p.deletedFaidas.slice(i, i + 100));
    if (error) throw error;
  }
}

let running: Promise<boolean> | null = null;
let applying = false;

/** Brings the account and the phone together. Safe to call at any time; false when it did not get through. */
export function sync(): Promise<boolean> {
  running ??= (async () => {
    const user = useAccount.getState().user;
    if (!supabase || !user) return false;
    useAccount.setState({ syncing: true });
    try {
      const account = await pull();
      // From here to setState nothing waits, so a session logged during the download is not lost.
      const before = useStore.getState();
      if (useAccount.getState().user?.id !== user.id) return false;
      const { onboarded } = before.profile;
      // Mid-welcome with a new account: there is nothing to keep yet. Finishing the welcome screens starts the next sync.
      if (!onboarded && !account.settings && !account.shelf.length) return true;
      const { phone, push: changes } = mergeReading(before, account, before.ownerId !== user.id);
      const kept = new Set(phone.faidas.map((f) => f.id));
      before.faidas.filter((f) => !kept.has(f.id)).forEach((f) => deletePhoto(f.photoUri));
      const current = before.currentBookId ?? Object.values(phone.shelf).find((e) => e.status === 'reading')?.bookId ?? null;
      applying = true;
      // A reader who comes back on a new phone skips the rest of the welcome.
      if (!onboarded) phone.profile = { ...phone.profile, onboarded: true };
      useStore.setState({ ...phone, currentBookId: current, ownerId: user.id });
      applying = false;
      if (!nothingToPush(changes)) await push(user.id, changes);
      useAccount.setState({ failed: false });
      return true;
    } catch {
      useAccount.setState({ failed: true });
      return false;
    } finally {
      applying = false;
      useAccount.setState({ syncing: false });
    }
  })().finally(() => { running = null; });
  return running;
}

/** A sync that includes what just changed: one already on its way may have missed it. */
export const syncChanges = () => (running ?? Promise.resolve(true)).then(() => sync());

/** Picks up a saved sign-in, then syncs when the app opens and a moment after each change. Call once. */
export function startAccount() {
  const client = supabase;
  if (!client) return;
  client.auth.getSession().then(({ data }) => {
    if (!data.session) return;
    enter(data.session.user);
    void sync();
    void loadCircles(true);
  }).catch(() => {});
  client.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') useAccount.setState({ user: null }); });
  // The reader removed the app from their Apple ID settings.
  if (Platform.OS === 'ios') Apple.addRevokeListener(() => { if (!deleting && useAccount.getState().user?.apple) void signOut(); });

  AppState.addEventListener('change', (state) => {
    if (state !== 'active') { void client.auth.stopAutoRefresh(); return; }
    void client.auth.startAutoRefresh();
    void sync();
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  useStore.subscribe((s, old) => {
    if (applying || !useAccount.getState().user) return;
    if (s.shelf === old.shelf && s.sessions === old.sessions && s.faidas === old.faidas && s.profile === old.profile) return;
    clearTimeout(timer);
    timer = setTimeout(() => { void syncChanges(); }, 2000);
  });
}
