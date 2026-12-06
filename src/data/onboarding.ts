import { create } from 'zustand';

/** Choices made during onboarding, before they're committed to the main store. */
export const useOnboarding = create<{ books: string[]; toggleBook: (id: string) => void; reset: () => void }>((set) => ({
  books: ['atomic'],
  toggleBook: (id) => set((s) => ({ books: s.books.includes(id) ? s.books.filter((b) => b !== id) : [...s.books, id] })),
  reset: () => set({ books: ['atomic'] }),
}));
