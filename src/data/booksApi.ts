import { Platform } from 'react-native';
import type { Book } from './types';

/** Book lookup through the Google Books API (good Arabic coverage). */
const API = 'https://www.googleapis.com/books/v1/volumes';

/**
 * Optional API key, set at build time (EAS env or .env.local), never committed.
 * Without it, Google counts requests per network address, and many phones on a
 * carrier share one, so searches can be refused at busy times. The key is
 * restricted in Google Cloud to iOS app store.tadabbar.app and to the Books API, and
 * Google checks that restriction against this header.
 */
const KEY = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_KEY;
const BUNDLE_ID = 'store.tadabbar.app';
const keyed = !!KEY && Platform.OS === 'ios';

export type FoundBook = Omit<Book, 'cover' | 'ink'> & { cover?: string; ink?: string };

interface Volume {
  id: string;
  volumeInfo: { title?: string; subtitle?: string; authors?: string[]; pageCount?: number; industryIdentifiers?: { type: string; identifier: string }[] };
}

const toBook = (v: Volume): FoundBook | null => {
  const i = v.volumeInfo;
  if (!i?.title) return null;
  const isbn = i.industryIdentifiers?.find((x) => x.type === 'ISBN_13')?.identifier ?? i.industryIdentifiers?.[0]?.identifier;
  return { id: `g-${v.id}`, title: i.title, author: i.authors?.join('، ') ?? '', pages: i.pageCount || 0, isbn };
};

/** Why a lookup came back empty: no connection, or the service refused or timed out. */
export type LookupError = 'offline' | 'failed';
export interface Lookup { books: FoundBook[]; error?: LookupError }

async function query(q: string, max = 12): Promise<Lookup> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const url = `${API}?q=${encodeURIComponent(q)}&maxResults=${max}&printType=books`;
    let res = keyed
      ? await fetch(`${url}&key=${KEY}`, { signal: ctrl.signal, headers: { 'X-Ios-Bundle-Identifier': BUNDLE_ID } })
      : await fetch(url, { signal: ctrl.signal });
    // A key that is wrong or not yet active should not break search: try once without it.
    if (keyed && (res.status === 400 || res.status === 403)) res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return { books: [], error: 'failed' };
    const json = (await res.json()) as { items?: Volume[] };
    return { books: (json.items ?? []).map(toBook).filter((b): b is FoundBook => !!b) };
  } catch (e) {
    // fetch rejects with a TypeError when there is no network; an abort means it timed out.
    return { books: [], error: e instanceof TypeError ? 'offline' : 'failed' };
  } finally {
    clearTimeout(timer);
  }
}

export const searchBooks = (q: string) => query(q);
export const findByIsbn = async (isbn: string) => {
  const r = await query(`isbn:${isbn}`, 1);
  return { book: r.books[0] ?? null, error: r.error };
};
