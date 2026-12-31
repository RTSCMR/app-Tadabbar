import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Between, BookPanel, BookProgress, BookRow, H1, LinkButton, Meta, PRESS_SCALE, RowButton, Screen, SecondaryButton, SectionTitle, Txt } from '@/components';
import { pct, useStore } from '@/data/store';
import type { ShelfEntry } from '@/data/types';
import { dayKey } from '@/domain/dates';
import { inPlan, notStarted, planYearOf } from '@/domain/plan';
import { space } from '@/theme';

const open = (id: string) => router.push({ pathname: '/book/[id]', params: { id } });

export default function Library() {
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const { resumeBook } = useStore.getState();
  const entries = Object.values(shelf).filter((e) => books[e.bookId]);
  const reading = entries.filter((e) => e.status === 'reading');
  const year = planYearOf(dayKey());
  const rest = entries.filter((e) => e.status === 'paused');
  const plan = rest.filter((e) => inPlan(e, year));
  const later = rest.filter((e) => !inPlan(e, year) && notStarted(e));
  const paused = rest.filter((e) => !inPlan(e, year) && !notStarted(e));
  const done = entries.filter((e) => e.status === 'done').sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''));

  const group = (title: string, items: ShelfEntry[], meta: (e: ShelfEntry) => string, link?: ReactNode) => (items.length ? (
    <View style={{ gap: 14, marginTop: 12 }}>
      <SectionTitle title={title} action={link} />
      {items.map((e) => (
        <BookRow key={e.bookId} book={books[e.bookId]} meta={meta(e)} onPress={() => open(e.bookId)}
          action={notStarted(e) ? <RowButton label="ابدأه" accessibilityLabel={`ابدأ ${books[e.bookId].title}`} onPress={() => resumeBook(e.bookId)} /> : undefined} />
      ))}
    </View>
  ) : null);

  return (
    <Screen style={{ paddingBottom: space.tabs }} gap={12}>
      <Between>
        <H1 size={34}>مكتبتي</H1>
        <Meta>تقرأها الآن</Meta>
      </Between>

      {reading.map((e) => {
        const b = books[e.bookId];
        return (
          <Pressable key={e.bookId} accessibilityRole="button" accessibilityLabel={`${b.title}، صفحة ${e.page} من ${e.pages}`} onPress={() => open(e.bookId)}
            style={({ pressed }) => ({ transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
            <BookPanel book={b} spine={10} style={{ paddingVertical: 18, gap: 10 }}>
              <Between style={{ alignItems: 'flex-start' }}>
                <Txt head size={25} weight={800} lh={1.5} color={b.ink} style={{ flex: 1 }}>{b.title}</Txt>
                <Txt head size={18} weight={700} lh={2} color={b.ink}>{pct(e)}%</Txt>
              </Between>
              <Txt size={14} color={b.ink}>{b.author ? `${b.author} · ` : ''}صفحة {e.page} من {e.pages}</Txt>
              <BookProgress value={pct(e)} ink={b.ink} />
            </BookPanel>
          </Pressable>
        );
      })}
      {!reading.length ? <Meta size={15}>ما فيه كتاب مفتوح. أضف كتاب أو ابدأ واحد من اللي تحت.</Meta> : null}
      <SecondaryButton label="+ أضف كتاب" onPress={() => router.push('/add-book')} />

      {group(`خطة ${year}`, plan, (e) => (e.page ? `وقفت عند صفحة ${e.page}` : `${e.pages} صفحة`), <LinkButton label="عدّل الخطة" onPress={() => router.push('/plan')} />)}
      {group('بعدين', later, (e) => `${e.pages} صفحة`)}
      {group('موقوفة', paused, (e) => `وقفت عند صفحة ${e.page} · ترجع له متى ما بغيت`)}
      {group('خلّصتها', done, (e) => `خلّصته${e.rating ? ` · ${e.rating} من 5` : ''}`)}
    </Screen>
  );
}
