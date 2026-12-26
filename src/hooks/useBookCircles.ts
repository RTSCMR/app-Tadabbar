import { useAccount } from '@/data/account';
import { useCircles } from '@/data/circles';
import type { Book } from '@/data/types';
import { Circle, hasEnded, isCircleFor } from '@/domain/circles';
import { dayKey } from '@/domain/dates';

/** The circles the reader is in for a book and can still write to. */
export function useBookCircles(book: Book | undefined): Circle[] {
  const user = useAccount((s) => s.user);
  const { circles } = useCircles();
  if (!user || !book) return [];
  const today = dayKey();
  return (circles ?? []).filter((c) => c.joined && !hasEnded(c, today) && isCircleFor(c, book));
}
