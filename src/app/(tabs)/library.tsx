import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { BookCover, Progress, Screen, TextButton, Txt } from '@/components';
import { pct, useStore } from '@/data/store';
import type { ShelfEntry } from '@/data/types';
import { useTheme } from '@/theme';

export default function Library() {
  const t = useTheme();
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const entries = Object.values(shelf);
  const reading = entries.filter((e) => e.status === 'reading');
  const paused = entries.filter((e) => e.status === 'paused');
  const done = entries.filter((e) => e.status === 'done').sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''));

  const row = (e: ShelfEntry, sub: string, bar = true) => {
    const b = books[e.bookId];
    if (!b) return null;
    return (
      <Pressable key={e.bookId} onPress={() => router.push({ pathname: '/book/[id]', params: { id: e.bookId } })}
        style={({ pressed }) => ({ flexDirection: 'row', gap: 14, alignItems: 'center', opacity: pressed ? 0.7 : 1 })}>
        <BookCover book={b} width={52} height={78} />
        <View style={{ flex: 1, gap: 4 }}>
          <Txt size={16} weight={700} numberOfLines={1}>{b.title}</Txt>
          <Txt size={13} color={t.mu} numberOfLines={1}>{sub}</Txt>
          {bar ? <View style={{ flexDirection: 'row' }}><Progress value={pct(e)} height={4} /></View> : null}
        </View>
      </Pressable>
    );
  };

  return (
    <Screen style={{ paddingBottom: 120 }} gap={24}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt size={30} weight={700} lh={1.35}>مكتبتي</Txt>
        <TextButton onPress={() => router.push('/add-book')}>+ أضف كتاب</TextButton>
      </View>

      <View style={{ gap: 14 }}>
        <Txt size={13} weight={700} color={t.mu}>تقرأها الآن</Txt>
        {reading.length ? reading.map((e) => row(e, `${books[e.bookId]?.author} · صفحة ${e.page} من ${e.pages}`))
          : <Txt size={14} color={t.mu}>ما فيه كتاب مفتوح. أضف كتاب أو رجّع واحد من الموقوفة.</Txt>}
      </View>

      {paused.length ? (
        <View style={{ gap: 14 }}>
          <Txt size={13} weight={700} color={t.mu}>موقوفة</Txt>
          {paused.map((e) => row(e, `وقفت عند صفحة ${e.page} · ترجع له متى ما بغيت`, false))}
        </View>
      ) : null}

      {done.length ? (
        <View style={{ gap: 14 }}>
          <Txt size={13} weight={700} color={t.mu}>خلّصتها</Txt>
          {done.map((e) => row(e, `خلّصته${e.rating ? ` · ${'★'.repeat(e.rating)}` : ''}`, false))}
        </View>
      ) : null}
    </Screen>
  );
}
