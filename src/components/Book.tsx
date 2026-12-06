import { View, ViewStyle } from 'react-native';
import type { Book } from '@/data/types';
import { Txt } from './Txt';

interface Props {
  book: Pick<Book, 'title' | 'author' | 'cover' | 'ink'>;
  width: number;
  height?: number;
  showAuthor?: boolean;
  glow?: boolean;
  style?: ViewStyle;
}

/** A typographic book cover: title on a coloured board with a darker spine edge. */
export function BookCover({ book, width, height = Math.round(width * 1.5), showAuthor, glow, style }: Props) {
  const size = Math.max(11, Math.round(width / 6.2));
  return (
    <View
      style={[{
        width, height, borderRadius: 6, backgroundColor: book.cover, padding: Math.round(width / 9),
        justifyContent: 'space-between', overflow: 'hidden',
        boxShadow: glow ? '0 24px 50px rgba(0,0,0,0.45), 0 0 60px rgba(255,178,63,0.16)' : undefined,
      }, style]}
    >
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: Math.max(3, width / 20), backgroundColor: 'rgba(0,0,0,0.14)' }} />
      <Txt size={size} weight={700} color={book.ink} lh={1.3} numberOfLines={4}>{book.title}</Txt>
      {showAuthor ? (
        <View style={{ gap: 6 }}>
          <View style={{ width: 20, height: 2, backgroundColor: book.ink, opacity: 0.5 }} />
          <Txt size={Math.max(10, size - 6)} color={book.ink} numberOfLines={1}>{book.author}</Txt>
        </View>
      ) : null}
    </View>
  );
}
