import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BookPanel, BookRow, Field, H2, H3, IconStar, Meta, Num, PrimaryButton, Rise, RowButton, Screen, SessionNotes, Txt } from '@/components';
import { useCircles } from '@/data/circles';
import { useStore } from '@/data/store';
import { countLabel } from '@/domain/arabic';
import { isCircleFor } from '@/domain/circles';
import { dayKey } from '@/domain/dates';
import { inPlan, notStarted, planYearOf } from '@/domain/plan';
import { useTheme } from '@/theme';

const RATE = ['', 'ما عجبني', 'عادي', 'حلو', 'عجبني كثير', 'من أفضل اللي قريت'];

export default function FinishBook() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const book = useStore((s) => s.books[id]);
  const entry = useStore((s) => s.shelf[id]);
  const allSessions = useStore((s) => s.sessions);
  const allNotes = useStore((s) => s.faidas);
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const { finishBook, setCurrent, resumeBook } = useStore.getState();
  const { circles } = useCircles();
  const inCircle = !!book && !!circles?.some((c) => c.joined && isCircleFor(c, book));
  // What they wrote in the session that ended the book. The reward screen, which offers it otherwise, is skipped here.
  const written = useStore((s) => (s.lastResult?.bookId === id ? s.lastResult.faidaIds : undefined));
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [next, setNext] = useState<string | null>(null);

  const stats = useMemo(() => {
    const ss = allSessions.filter((s) => s.bookId === id);
    return {
      days: new Set(ss.map((s) => s.day)).size,
      sessions: ss.length,
      notes: allNotes.filter((f) => f.bookId === id).length,
    };
  }, [allSessions, allNotes, id]);
  const year = planYearOf(dayKey());
  // The plan's books first: this is the moment it helps.
  const others = Object.values(shelf).filter((e) => e.bookId !== id && e.status !== 'done' && books[e.bookId])
    .sort((a, b) => Number(inPlan(b, year)) - Number(inPlan(a, year)));

  if (!book || !entry) return null;
  const save = () => {
    finishBook(id, rating, review.trim());
    if (next) (shelf[next]?.status === 'paused' ? resumeBook : setCurrent)(next);
    router.dismissTo('/');
  };

  return (
    <Screen edges={['top', 'bottom']} gap={16} footer={<PrimaryButton label="احفظ وارجع لليوم" onPress={save} />}>
      <Rise>
        <BookPanel book={book} style={{ minHeight: 300, paddingTop: 30, paddingBottom: 28 }}>
          <Txt size={17} weight={700} color={book.ink}>خلّصت الكتاب</Txt>
          <View style={{ flex: 1, minHeight: 40 }} />
          <Txt accessibilityRole="header" head size={42} weight={800} lh={1.45} color={book.ink}>{book.title}</Txt>
          <Txt size={16} color={book.ink} style={{ marginTop: 6 }}>من أول صفحة لآخرها. هذا إنجاز.</Txt>
        </BookPanel>
      </Rise>
      <Rise delay={70} style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <Num size={44}>{stats.days}</Num>
          <H3>{stats.days > 2 && stats.days < 11 ? 'أيام قراءة' : 'يوم قراءة'}</H3>
        </View>
        <Txt size={16} lh={1.75} color={t.tx2}>
          {countLabel(stats.sessions, 'جلسة وحدة', 'جلستين', 'جلسات', 'جلسة')} · {countLabel(stats.notes, 'فائدة وحدة', 'فائدتين', 'فوائد', 'فائدة')}
        </Txt>
        {inCircle ? <Meta size={15}>حلقتك على هالكتاب محفوظة لك في «التحديات»، وترجع لنقاشاتها متى ما بغيت.</Meta> : null}
      </Rise>
      {inCircle && written?.length ? <SessionNotes ids={written} book={book} /> : null}
      <View style={{ gap: 12, marginTop: 16 }}>
        <H2>وش رأيك فيه؟</H2>
        <View style={{ flexDirection: 'row', gap: 4, marginHorizontal: -7 }} accessibilityRole="radiogroup" accessibilityLabel="تقييم الكتاب">
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} onPress={() => setRating(n)} accessibilityRole="radio" accessibilityLabel={`${n} من 5`} accessibilityState={{ checked: rating === n }}
              style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
              <IconStar size={38} color={n <= rating ? t.tx : t.mu} filled={n <= rating} />
            </Pressable>
          ))}
        </View>
        <Meta>{RATE[rating] || 'اختر من 1 إلى 5'}</Meta>
        <Field label="سطر عن الكتاب (اختياري)" multiline value={review} onChangeText={setReview} placeholder="لو بتنصح فيه أحد، وش تقول؟" />
      </View>
      {others.length ? (
        <View style={{ gap: 14, marginTop: 8 }}>
          <H2>وش تقرأ بعده؟</H2>
          {others.map((e) => {
            const on = next === e.bookId;
            const toggle = () => setNext(on ? null : e.bookId);
            return (
              <BookRow key={e.bookId} book={books[e.bookId]} onPress={toggle}
                meta={notStarted(e) ? (inPlan(e, year) ? `في خطة ${year}` : 'ما بدأته للحين') : e.status === 'paused' ? `موقوف عند صفحة ${e.page}` : `صفحة ${e.page} من ${e.pages}`}
                action={<RowButton label={on ? 'التالي ✓' : 'اختره'} on={on} onPress={toggle} />} />
            );
          })}
        </View>
      ) : null}
    </Screen>
  );
}
