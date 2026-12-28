import { useEffect, useState } from 'react';
import { Lookup, searchBooks } from '@/data/booksApi';

const WAIT_MS = 450;
const NOTHING: Lookup & { query: string } = { query: '', books: [] };

/**
 * Looks a book up online a moment after the typing stops. An answer that arrives after the
 * text has changed is dropped, so the list never shows the results of an older search.
 */
export function useBookSearch(text: string) {
  const query = text.trim();
  const wanted = query.length >= 2;
  const [answer, setAnswer] = useState(NOTHING);

  useEffect(() => {
    if (!wanted) return;
    let open = true;
    const id = setTimeout(() => {
      void searchBooks(query).then((found) => { if (open) setAnswer({ ...found, query }); });
    }, WAIT_MS);
    return () => { open = false; clearTimeout(id); };
  }, [query, wanted]);

  // The last answer stays up while the next one is on its way.
  const { books, error } = wanted ? answer : NOTHING;
  return { books: books.filter((b) => b.pages > 0), error, loading: wanted && answer.query !== query };
}
