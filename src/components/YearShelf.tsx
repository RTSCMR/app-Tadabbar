import { View } from 'react-native';
import { pct, useStore } from '@/data/store';
import { booksLabel, When, yearBooks } from '@/domain/plan';
import { useTheme } from '@/theme';
import { Segmented } from './Stepper';

/** Wide goals stand on more, shorter rows, so the shelf never takes over a screen. */
const layout = (slots: number) => (slots <= 12 ? { perRow: Math.max(6, slots), height: 72 } : slots <= 36 ? { perRow: 12, height: 46 } : { perRow: 20, height: 28 });

/**
 * The year as a shelf with one place for each book of the goal. A finished book stands in its full colour,
 * one being read fills up from the bottom, one in the plan waits outlined in its colour, and an open place is a plain outline.
 */
export function YearShelf({ year, goal }: { year: number; goal: number }) {
  const t = useTheme();
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const { done, ahead } = yearBooks(Object.values(shelf).filter((e) => books[e.bookId]), year);
  const list = [...done, ...ahead];
  const slots = Math.max(goal, list.length);
  const { perRow, height } = layout(slots);
  const gap = perRow > 12 ? 3 : 5;
  const rows = Array.from({ length: Math.ceil(slots / perRow) }, (_, r) => r * perRow);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`رف ${year}: هدفك ${booksLabel(goal)}، خلّصت ${booksLabel(done.length)}، واخترت ${booksLabel(ahead.length)}`} style={{ gap: 8 }}>
      {rows.map((from) => (
        <View key={from} style={{ flexDirection: 'row', gap, borderBottomWidth: 2, borderColor: t.ln2 }}>
          {Array.from({ length: perRow }, (_, i) => {
            const n = from + i;
            const e = list[n];
            const corners = { borderTopStartRadius: 3, borderTopEndRadius: 3 } as const;
            if (n >= slots) return <View key={n} style={{ flex: 1 }} />;
            if (!e) return <View key={n} style={{ flex: 1, height, borderWidth: 1.5, borderBottomWidth: 0, borderColor: t.ln2, ...corners }} />;
            const cover = books[e.bookId].cover;
            return (
              <View key={n} style={{ flex: 1, height, overflow: 'hidden', justifyContent: 'flex-end', ...corners }}>
                <View style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: cover, opacity: 0.3 }} />
                <View style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, borderWidth: 2, borderBottomWidth: 0, borderColor: cover, ...corners }} />
                <View style={{ height: `${e.status === 'done' ? 100 : pct(e)}%`, backgroundColor: cover }} />
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** When a book will be read. */
export function WhenPicker({ value, year, onChange }: { value: When; year: number; onChange: (w: When) => void }) {
  return <Segmented label="متى تقرأه؟" value={value} onChange={onChange} options={[['now', 'أقرأه الحين'], ['plan', `خطة ${year}`], ['later', 'بعدين']]} />;
}
