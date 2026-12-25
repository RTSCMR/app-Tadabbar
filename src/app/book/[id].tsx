import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import { BookCover, Card, CircleRow, Dialog, PrimaryButton, Progress, Screen, SecondaryButton, TextButton, TopBar, Txt } from '@/components';
import { useCircles } from '@/data/circles';
import { pct, useStore } from '@/data/store';
import { photoSrc } from '@/data/photos';
import { isCircleFor } from '@/domain/circles';
import { shortDate } from '@/domain/dates';
import { useTheme } from '@/theme';

export default function BookDetail() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const book = useStore((s) => s.books[id]);
  const entry = useStore((s) => s.shelf[id]);
  const allSessions = useStore((s) => s.sessions);
  const allNotes = useStore((s) => s.faidas);
  const sessions = useMemo(() => allSessions.filter((x) => x.bookId === id), [allSessions, id]);
  const notes = useMemo(() => allNotes.filter((f) => f.bookId === id), [allNotes, id]);
  const { setCurrent, pauseBook, resumeBook, removeFaida } = useStore.getState();
  const { circles } = useCircles();
  const [askPause, setAskPause] = useState(false);
  if (!book || !entry) return null;

  const bookCircles = circles?.filter((c) => isCircleFor(c, book)) ?? [];
  const minutes = sessions.reduce((a, s) => a + s.minutes, 0);

  return (
    <Screen edges={['top', 'bottom']} gap={22}>
      <TopBar />
      <View style={{ alignItems: 'center', gap: 14 }}>
        <BookCover book={book} width={118} height={174} showAuthor glow />
        <View style={{ alignItems: 'center' }}>
          <Txt size={24} weight={700} center>{book.title}</Txt>
          <Txt size={14} color={t.mu} center>{book.author}</Txt>
        </View>
      </View>

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Progress value={pct(entry)} />
          <Txt size={13} weight={800} color={t.amt}>{pct(entry)}%</Txt>
        </View>
        <Txt size={13} color={t.mu}>
          صفحة {entry.page} من {entry.pages} · بدأته {shortDate(entry.startedAt)} · {sessions.length} جلسة · {minutes} دقيقة
        </Txt>
      </Card>

      {entry.status === 'reading' ? (
        <View style={{ gap: 8 }}>
          <PrimaryButton label={entry.page ? `كمّل من صفحة ${entry.page}` : 'ابدأ القراءة'} onPress={() => { setCurrent(id); router.push('/session'); }} />
          <TextButton onPress={() => setAskPause(true)} style={{ alignSelf: 'center' }}><Txt size={14} weight={700} color={t.mu}>وقّفت هذا الكتاب</Txt></TextButton>
        </View>
      ) : entry.status === 'paused' ? (
        <Card tint style={{ gap: 8 }}>
          <Txt size={15} weight={800}>موقوف عند صفحة {entry.page}</Txt>
          <Txt size={13} color={t.tx2}>سلسلتك ما تأثرت، وترجع له متى ما بغيت.</Txt>
          <SecondaryButton label="رجّعه لقراءاتي" onPress={() => resumeBook(id)} />
        </Card>
      ) : (
        <Card tint style={{ gap: 6 }}>
          <Txt size={15} weight={800}>خلّصته{entry.rating ? ` · ${'★'.repeat(entry.rating)}` : ''}</Txt>
          {entry.review ? <Txt size={14} color={t.tx2}>«{entry.review}»</Txt> : null}
        </Card>
      )}

      {bookCircles.length ? (
        <View style={{ gap: 12 }}>
          <Txt size={20} weight={700} lh={1.35}>لهذا الكتاب حلقة عامة</Txt>
          {bookCircles.map((c) => <CircleRow key={c.id} circle={c} />)}
        </View>
      ) : null}

      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={20} weight={700} lh={1.35}>ملاحظاتي</Txt>
          <Txt size={13} color={t.mu}>{notes.length} {notes.length === 1 ? 'ملاحظة' : 'ملاحظات'}</Txt>
        </View>
        {notes.length ? notes.map((n) => (
          <Card key={n.id} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Txt size={13} weight={700} color={t.amt}>صفحة {n.page}</Txt>
              <TextButton onPress={() => removeFaida(n.id)}><Txt size={13} color={t.dim}>حذف</Txt></TextButton>
            </View>
            <Txt size={15} lh={1.8}>{n.text}</Txt>
            {n.photoUri ? <Image source={{ uri: photoSrc(n.photoUri) }} style={{ width: 72, height: 96, borderRadius: 4 }} accessibilityLabel="صورة الصفحة" /> : null}
          </Card>
        )) : <Txt size={14} color={t.mu}>اللي يعلق معك من الكتاب بعد كل جلسة بيتجمع هنا.</Txt>}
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
