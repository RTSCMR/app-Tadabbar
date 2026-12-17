import { create } from 'zustand';
import type { Book } from './types';

/** Choices made during onboarding, before they're committed to the main store. */
interface Onboarding {
  books: string[];
  /** Books found online (not in the built-in list), by id. */
  extra: Record<string, Book>;
  toggleBook: (id: string, book?: Book) => void;
  reset: () => void;
}

export const useOnboarding = create<Onboarding>((set) => ({
  books: [],
  extra: {},
  toggleBook: (id, book) => set((s) => ({
    books: s.books.includes(id) ? s.books.filter((b) => b !== id) : [...s.books, id],
    extra: book ? { ...s.extra, [id]: book } : s.extra,
  })),
  reset: () => set({ books: [], extra: {} }),
}));
