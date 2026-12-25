import { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { Book } from '@/data/types';
import { BookThumb } from './Book';
import { PRESS_SCALE } from './Motion';
import { H3, Meta } from './Txt';

/** A book in a list: small cover, title, one quiet line, and an optional button at the end. */
export function BookRow({ book, meta, onPress, action, accessibilityLabel }: {
  book: Pick<Book, 'title' | 'cover' | 'ink'>; meta: string; onPress?: () => void; action?: ReactNode; accessibilityLabel?: string;
}) {
  const body = (
    <>
      <BookThumb book={book} />
      <View style={{ flex: 1 }}>
        <H3 size={16} numberOfLines={1}>{book.title}</H3>
        <Meta numberOfLines={2}>{meta}</Meta>
      </View>
    </>
  );
  const row = { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 } as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? `${book.title}، ${meta}`} onPress={onPress}
          style={({ pressed }) => ({ ...row, transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
          {body}
        </Pressable>
      ) : <View style={row}>{body}</View>}
      {action}
    </View>
  );
}
