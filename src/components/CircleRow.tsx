import { router } from 'expo-router';
import { Circle, readersLabel, whenLabel } from '@/domain/circles';
import { dayKey } from '@/domain/dates';
import { BookRow } from './BookRow';

export function CircleRow({ circle: c }: { circle: Circle }) {
  const meta = `${readersLabel(c.readers)} · ${whenLabel(c.starts_on, dayKey())}${c.joined ? ' · أنت فيها' : ''}`;
  return (
    <BookRow book={c} meta={meta} accessibilityLabel={`حلقة ${c.title}، ${meta}`}
      onPress={() => router.push({ pathname: '/circles/[id]', params: { id: c.id } })} />
  );
}
