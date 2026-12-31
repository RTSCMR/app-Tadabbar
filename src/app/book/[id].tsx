import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import {
  Between, BookPanel, BookProgress, Card, CircleRow, DeleteNote, Dialog, H2, H3, Meta, Num, PrimaryButton, Screen, SecondaryButton, ShareNote, TextButton, TopBar, Txt, WhenPicker,
} from '@/components';
import { dayKey, shortDate } from '@/domain/dates';
import { inPlan, notStarted, planYearOf, whenOf } from '@/domain/plan';
import { useCircles } from '@/data/circles';
import { pct, useStore } from '@/data/store';
import { online } from '@/data/supabase';
import { photoSrc } from '@/data/photos';
import { isCircleFor } from '@/domain/circles';
import { radius, useTheme } from '@/theme';

export default function BookDetail() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const book = useStore((s) => s.books[id]);
  const entry = useStore((s) => s.shelf[id]);
  const allSessions = useStore((s) => s.sessions);
  const allNotes = useStore((s) => s.faidas);
  const sessions = useMemo(() => allSessions.filter((x) => x.bookId === id), [allSessions, id]);
  const notes = useMemo(() => allNotes.filter((f) => f.bookId === id), [allNotes, id]);
  const inSession = useStore((s) => s.active?.bookId === id);
  const { setCurrent, setWhen, pauseBook, resumeBook } = useStore.getState();
  const { circles, ended } = useCircles();
  const [askPause, setAskPause] = useState(false);
  if (!book || !entry) return null;

  const bookCircles = [...(circles ?? []), ...ended].filter((c) => isCircleFor(c, book));
  const year = planYearOf(dayKey());
  const minutes = sessions.reduce((a, s) => a + s.minutes, 0);

  return (
    <Screen edges={['top', 'bottom']} gap={16}>
      <TopBar from="مكتبتي" />
      <BookPanel book={book} style={{ paddingTop: 28, minHeight: 290 }}>
        <Txt accessibilityRole="header" head size={40} weight={800} lh={1.45} color={book.ink}>{book.title}</Txt>
        {book.author ? <Txt size={17} color={book.ink}>{book.author}</Txt> : null}
        <View style={{ flex: 1, minHeight: 28 }} />
        <Txt size={14} color={book.ink} style={{ marginBottom: 12 }}>{notStarted(entry) ? 'ما بدأته للحين' : `بدأته ${shortDate(entry.startedAt)} · ${sessions.length} جلسة · ${minutes} دقيقة`}</Txt>
        <Between style={{ marginBottom: 10 }}>
          <Txt head size={15} weight={700} color={book.ink}>صفحة {entry.page} من {entry.pages}</Txt>
          <Txt head size={15} weight={700} color={book.ink}>{pct(entry)}%</Txt>
        </Between>
        <BookProgress value={pct(entry)} ink={book.ink} />
      </BookPanel>

      {entry.status !== 'done' && !entry.page && !inSession ? (
        <View style={{ gap: 8 }}>
          <H3>متى تقرأه؟</H3>
          <WhenPicker value={whenOf(entry, year)} year={year} onChange={(w) => setWhen(id, w, year)} />
        </View>
      ) : null}

      {notStarted(entry) ? (
        <PrimaryButton label="ابدأ القراءة" onPress={() => { resumeBook(id); router.push('/session'); }} />
      ) : entry.status === 'reading' ? (
        <View style={{ gap: 8 }}>
          <PrimaryButton label={entry.page ? `كمّل من صفحة ${entry.page}` : 'ابدأ القراءة'} onPress={() => { setCurrent(id); router.push('/session'); }} />
          {online ? <SecondaryButton label="اقرأه مع أصدقائك" onPress={() => router.push({ pathname: '/circles/new', params: { book: id } })} /> : null}
          <TextButton onPress={() => setAskPause(true)}>وقّفت هذا الكتاب</TextButton>
        </View>
      ) : entry.status === 'paused' ? (
        <View style={{ gap: 14 }}>
          <Meta size={15}>موقوف عند صفحة {entry.page}. سلسلتك ما تأثرت، وترجع له متى ما بغيت.</Meta>
          <PrimaryButton label="رجّعه لقراءاتي" onPress={() => resumeBook(id)} />
          {inPlan(entry, year) ? <Meta size={15}>في خطة {year}.</Meta> : <SecondaryButton label={`حطه في خطة ${year}`} onPress={() => setWhen(id, 'plan', year)} />}
        </View>
      ) : (
        <View style={{ gap: 4 }}>
          <H3>خلّصته{entry.rating ? ` · ${entry.rating} من 5` : ''}</H3>
          {entry.review ? <Txt size={16} lh={1.75} color={t.tx2}>«{entry.review}»</Txt> : null}
        </View>
      )}

      {bookCircles.length ? (
        <View style={{ gap: 14, marginTop: 8 }}>
          <H2>حلقات هالكتاب</H2>
          {bookCircles.map((c) => <CircleRow key={c.id} circle={c} />)}
        </View>
      ) : null}

      <View style={{ gap: 16, marginTop: 8 }}>
        <Between>
          <H2>ملاحظاتي</H2>
          <Meta>{notes.length} {notes.length === 1 ? 'ملاحظة' : 'ملاحظات'}</Meta>
        </Between>
        {notes.length ? notes.map((n) => (
          <Card key={n.id} style={{ paddingTop: 0, gap: 14 }}>
            <Between style={{ alignItems: 'flex-start' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, backgroundColor: book.cover }}>
                <Txt size={13} weight={600} lh={1.4} color={book.ink}>صفحة</Txt>
                <Num size={26} color={book.ink}>{n.page}</Num>
              </View>
              <DeleteNote note={n} style={{ marginTop: 4 }} />
            </Between>
            <Txt head size={18} weight={600} lh={1.8}>{n.text}</Txt>
            {n.photoUri ? <Image source={{ uri: photoSrc(n.photoUri) }} style={{ width: 72, height: 96, borderRadius: radius.inner }} accessibilityLabel="صورة الصفحة" /> : null}
            <ShareNote note={n} book={book} />
          </Card>
        )) : <Meta size={15}>اللي يعلق معك من الكتاب بعد كل جلسة بيتجمع هنا.</Meta>}
      </View>

      <Dialog
        visible={askPause}
        title={`توقّف «${book.title}»؟`}
        body="مو كل كتاب لازم يكمل. نحفظ لك وين وقفت لو حبيت ترجع. سلسلتك ما تتأثر، وينتقل الكتاب لقسم «موقوفة» في مكتبتك."
        confirm="وقّفه"
        cancel="لا، بكمّل"
        onCancel={() => setAskPause(false)}
        onConfirm={() => { pauseBook(id); setAskPause(false); if (router.canGoBack()) router.back(); else router.replace('/library'); }}
      />
    </Screen>
  );
}
