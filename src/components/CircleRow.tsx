import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Circle, readersLabel, whenLabel } from '@/domain/circles';
import { dayKey } from '@/domain/dates';
import { useTheme } from '@/theme';
import { BookCover } from './Book';
import { PRESS_SCALE } from './Motion';
import { Txt } from './Txt';

export function CircleRow({ circle: c }: { circle: Circle }) {
  const t = useTheme();
  const meta = `${readersLabel(c.readers)} · ${whenLabel(c.starts_on, dayKey())}`;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`حلقة ${c.title}، ${meta}`}
      onPress={() => router.push({ pathname: '/circles/[id]', params: { id: c.id } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
      <BookCover book={c} width={48} height={72} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt size={16} weight={700} numberOfLines={1}>{c.title}</Txt>
        <Txt size={13} color={t.mu}>{meta}</Txt>
      </View>
    </Pressable>
  );
}
