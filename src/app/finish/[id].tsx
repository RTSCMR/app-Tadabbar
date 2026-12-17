import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BookCover, Card, Field, Glow, PrimaryButton, Screen, Txt, Rise } from '@/components';
import { useStore } from '@/data/store';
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
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [next, setNext] = useState<string | null>(null);

  const stats = useMemo(() => {
    const ss = allSessions.filter((s) => s.bookId === id);
    return [
      { v: String(new Set(ss.map((s) => s.day)).size), l: 'يوم قراءة' },
      { v: String(ss.length), l: 'جلسة' },
      { v: String(allNotes.filter((f) => f.bookId === id).length), l: 'فائدة' },
    ];
  }, [allSessions, allNotes, id]);
  const others = Object.values(shelf).filter((e) => e.bookId !== id && e.status !== 'done' && books[e.bookId]);

  if (!book || !entry) return null;
  const save = () => {
    finishBook(id, rating, review.trim());
    if (next) (shelf[next]?.status === 'paused' ? resumeBook : setCurrent)(next);
    router.dismissTo('/');
  };

  return (
    <Screen edges={['top', 'bottom']} gap={20} footer={<PrimaryButton label="احفظ وارجع لليوم" onPress={save} />}>
      <Glow size={480} top={-40} opacity={0.22} />
      <Rise lead style={{ alignItems: 'center', gap: 12, paddingTop: 30 }}>
        <Txt size={14} weight={800} color={t.amt} center>خلّصت الكتاب</Txt>
        <BookCover book={book} width={100} height={148} showAuthor glow />
        <Txt size={24} weight={700} center>{book.title}</Txt>
        <Txt size={14} color={t.mu} center>من أول صفحة لآخرها. هذا إنجاز.</Txt>
      </Rise>
      <Rise delay={70} style={{ flexDirection: 'row', gap: 10 }}>
        {stats.map((m) => (
          <Card key={m.l} style={{ flex: 1, alignItems: 'center', gap: 0, padding: 12 }}>
            <Txt size={24} weight={700} center lh={1.2} style={{ fontVariant: ['tabular-nums'] }}>{m.v}</Txt>
            <Txt size={13} color={t.mu} center>{m.l}</Txt>
          </Card>
        ))}
      </Rise>
      <View style={{ gap: 10 }}>
        <Txt size={20} weight={700} lh={1.35}>وش رأيك فيه؟</Txt>
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }} accessibilityRole="radiogroup" accessibilityLabel="تقييم الكتاب">
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} onPress={() => setRating(n)} accessibilityLabel={`${n} من 5`} accessibilityState={{ selected: rating === n }} hitSlop={4}>
              <Txt size={36} color={n <= rating ? t.am : t.tr} center lh={1.2}>★</Txt>
            </Pressable>
          ))}
        </View>
        <Txt size={13} color={t.mu} center>{RATE[rating] || 'اختر من 1 إلى 5'}</Txt>
        <Field label="سطر عن الكتاب (اختياري)" multiline value={review} onChangeText={setReview} placeholder="لو بتنصح فيه أحد، وش تقول؟" />
      </View>
      {others.length ? (
        <View style={{ gap: 12 }}>
          <Txt size={20} weight={700} lh={1.35}>وش تقرأ بعده؟</Txt>
          {others.map((e) => {
            const b = books[e.bookId];
            const on = next === e.bookId;
            return (
              <Pressable key={e.bookId} onPress={() => setNext(on ? null : e.bookId)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <BookCover book={b} width={40} height={60} />
                <View style={{ flex: 1 }}>
                  <Txt size={15} weight={700}>{b.title}</Txt>
                  <Txt size={13} color={t.mu}>{e.status === 'paused' ? `موقوف عند صفحة ${e.page}` : `صفحة ${e.page} من ${e.pages}`}</Txt>
                </View>
                <View style={{ height: 34, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', backgroundColor: on ? t.am : t.s2 }}>
                  <Txt size={13} weight={800} color={on ? t.onam : t.tx} lh={1.2}>{on ? 'التالي ✓' : 'اختره'}</Txt>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </Screen>
  );
}
