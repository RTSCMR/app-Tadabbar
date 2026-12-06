import type { Book } from './types';

/** Book lookup through the Google Books public API (good Arabic coverage, no key needed at low volume). */
const API = 'https://www.googleapis.com/books/v1/volumes';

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

async function query(q: string, max = 12): Promise<FoundBook[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`${API}?q=${encodeURIComponent(q)}&maxResults=${max}&printType=books`, { signal: ctrl.signal });
    if (!res.ok) return [];
    const json = (await res.json()) as { items?: Volume[] };
    return (json.items ?? []).map(toBook).filter((b): b is FoundBook => !!b);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export const searchBooks = (q: string) => query(q);
export const findByIsbn = async (isbn: string) => (await query(`isbn:${isbn}`, 1))[0] ?? null;
