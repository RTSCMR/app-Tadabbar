import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BookPanel, Dialog, H2, H3, Meta, Num, PrimaryButton, Screen, TextButton, TopBar, Txt } from '@/components';
import { joinCircle, JoinError, leaveCircle, sync, useAccount } from '@/data/account';
import { fetchStations, useCircles } from '@/data/circles';
import { useStore } from '@/data/store';
import { Circle, isCircleFor, readersLabel, Station, whenLabel } from '@/domain/circles';
import { dayKey, shortDate } from '@/domain/dates';

export default function CircleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { circles, failed } = useCircles();
  const circle = circles?.find((c) => c.id === id);
  const [stations, setStations] = useState<Station[] | null | 'loading'>('loading');

  useEffect(() => {
    let open = true;
    fetchStations(id).then((s) => { if (open) setStations(s); });
    return () => { open = false; };
  }, [id, circle?.joined]);

  if (!circle) {
    return (
      <Screen edges={['top', 'bottom']}>
        <TopBar from="حلقة عامة" />
        <Meta size={15}>
          {circles ? 'هالحلقة انتهت أو ما عادت موجودة.' : failed ? 'ما قدرنا نجيب الحلقة. تأكد من النت.' : 'نجيب الحلقة…'}
        </Meta>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']} gap={18}>
      <TopBar from="حلقة عامة" />
      <BookPanel book={circle}>
        <Txt accessibilityRole="header" head size={36} weight={800} lh={1.45} color={circle.ink}>{circle.title}</Txt>
        <Txt size={16} color={circle.ink}>{circle.author}</Txt>
        <Txt head size={17} weight={700} color={circle.ink} style={{ marginTop: 34 }}>{readersLabel(circle.readers)}</Txt>
        <Txt size={15} lh={1.7} color={circle.ink}>{whenLabel(circle.starts_on, dayKey())} · تنتهي {shortDate(circle.ends_on)}</Txt>
        {circle.typical_page ? <Txt size={15} lh={1.7} color={circle.ink}>أغلب القرّاء حول صفحة {circle.typical_page}</Txt> : null}
      </BookPanel>

      <Membership circle={circle} />

      <H2 style={{ marginTop: 10 }}>محطات النقاش</H2>
      {stations === 'loading' ? <Meta size={15}>نجيب المحطات…</Meta>
        : !stations ? <Meta size={15}>ما قدرنا نجيب المحطات. تأكد من النت.</Meta>
          : !stations.length ? <Meta size={15}>ما فيه محطات لهالحلقة.</Meta>
            : stations.map((s) => (
              <View key={s.id} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
                <Num size={22} style={{ minWidth: 58 }}>{s.page}</Num>
                <View style={{ flex: 1 }}>
                  <H3 size={16}>{s.title}</H3>
                  <Meta>{s.question ?? `تنفتح لما توصل صفحة ${s.page}`}</Meta>
                </View>
              </View>
            ))}
    </Screen>
  );
}

const PROBLEM: Record<JoinError, string> = {
  full: 'الحلقة امتلت.',
  closed: 'هالحلقة ما عادت مفتوحة.',
  failed: 'ما ضبطت هالمرة. تأكد من النت وجرّب مرة ثانية.',
};

/** Join, or keep reading with the circle and leave it. */
function Membership({ circle }: { circle: Circle }) {
  const user = useAccount((s) => s.user);
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const { addBook, resumeBook, setCurrent } = useStore.getState();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<JoinError | null>(null);
  const [askLeave, setAskLeave] = useState(false);
  const mine = Object.values(shelf).find((e) => books[e.bookId] && isCircleFor(circle, books[e.bookId]));

  const join = async () => {
    if (!user) { router.push('/sign-in'); return; }
    setBusy(true);
    setProblem(null);
    const e = await joinCircle(circle.id, mine?.bookId ?? circle.book_id);
    if (!e && !mine) {
      addBook({ id: circle.book_id, title: circle.title, author: circle.author, pages: circle.pages, cover: circle.cover, ink: circle.ink, isbn: circle.isbn ?? undefined });
      void sync();
    }
    setProblem(e);
    setBusy(false);
  };
  const leave = async () => {
    setAskLeave(false);
    setProblem((await leaveCircle(circle.id)) ? null : 'failed');
  };
  const read = () => {
    if (!mine) return;
    if (mine.status === 'paused') resumeBook(mine.bookId); else setCurrent(mine.bookId);
    router.push('/session');
  };

  return (
    <View style={{ gap: 6 }}>
      {!circle.joined ? (
        <>
          <PrimaryButton label={busy ? 'لحظة…' : 'انضم للحلقة'} disabled={busy} onPress={() => void join()} />
          {!user ? <Meta center>تحتاج حساب عشان تنضم.</Meta> : !mine ? <Meta center>ونضيف الكتاب لمكتبتك.</Meta> : null}
        </>
      ) : (
        <>
          {mine && mine.status !== 'done' ? <PrimaryButton label={mine.page ? `كمّل من صفحة ${mine.page}` : 'ابدأ القراءة'} onPress={read} /> : null}
          <TextButton onPress={() => setAskLeave(true)}>اطلع من الحلقة</TextButton>
        </>
      )}
      {problem ? <Meta center>{PROBLEM[problem]}</Meta> : null}
      <Dialog visible={askLeave} title="تطلع من الحلقة؟" body="كتابك وجلساتك تبقى عندك، وتقدر ترجع تنضم لو باقي فيها مكان."
        confirm="اطلع" cancel="لا، ببقى" onCancel={() => setAskLeave(false)} onConfirm={() => void leave()} />
    </View>
  );
}
