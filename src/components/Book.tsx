import { ReactNode } from 'react';
import { View, ViewStyle } from 'react-native';
import type { Book } from '@/data/types';
import { Txt } from './Txt';

type Colours = Pick<Book, 'cover' | 'ink'>;

/** The darker edge a book is bound on. It sits on the start side: Arabic books open from the right. */
const Spine = ({ width }: { width: number }) => (
  <View style={{ position: 'absolute', start: 0, top: 0, bottom: 0, width, backgroundColor: 'rgba(0,0,0,0.14)' }} />
);

const corners = (page: number, spine: number): ViewStyle => ({
  borderTopStartRadius: spine, borderBottomStartRadius: spine, borderTopEndRadius: page, borderBottomEndRadius: page, overflow: 'hidden',
});

/** A book you can read from: a wide panel in the book's own colour. */
export function BookPanel({ book, spine = 12, children, style }: { book: Colours; spine?: number; children: ReactNode; style?: ViewStyle }) {
  return (
    <View style={[{ backgroundColor: book.cover, paddingVertical: 24, paddingStart: spine + 20, paddingEnd: 22 }, corners(18, 6), style]}>
      <Spine width={spine} />
      {children}
    </View>
  );
}

/** A small blank cover, next to the title it belongs to. */
export function BookThumb({ book }: { book: Colours }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[{ width: 52, height: 70, backgroundColor: book.cover }, corners(8, 3)]}>
      <Spine width={5} />
    </View>
  );
}

/** A cover with its title on it, for grids. */
export function BookCover({ book, children, style }: { book: Colours & Pick<Book, 'title'>; children?: ReactNode; style?: ViewStyle }) {
  return (
    <View style={[{ backgroundColor: book.cover, paddingTop: 10, paddingBottom: 8, paddingStart: 13, paddingEnd: 8 }, corners(12, 5), style]}>
      <Spine width={5} />
      <Txt head size={14} weight={700} color={book.ink} lh={1.4} numberOfLines={4}>{book.title}</Txt>
      {children}
    </View>
  );
}

/** How far you are, drawn in the book's ink. */
export function BookProgress({ value, ink }: { value: number; ink: string }) {
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(0,0,0,0.18)' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, value))}%`, height: '100%', borderRadius: 4, backgroundColor: ink }} />
    </View>
  );
}
