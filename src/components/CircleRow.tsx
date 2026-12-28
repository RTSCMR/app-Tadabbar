import { router } from 'expo-router';
import { Circle, endedLabel, hasEnded, readersLabel, whenLabel } from '@/domain/circles';
import { dayKey } from '@/domain/dates';
import { BookRow } from './BookRow';

export function CircleRow({ circle: c }: { circle: Circle }) {
  const today = dayKey();
  const when = hasEnded(c, today) ? endedLabel(c.ends_on) : whenLabel(c.starts_on, today);
  const meta = `${readersLabel(c.readers)} · ${when}${c.joined ? ' · أنت فيها' : ''}`;
  return (
    <BookRow book={c} meta={meta} accessibilityLabel={`حلقة ${c.title}، ${meta}`}
      onPress={() => router.push({ pathname: '/circles/[id]', params: { id: c.id } })} />
  );
}
