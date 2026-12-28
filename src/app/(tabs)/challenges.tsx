import { Redirect, router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { BookPanel, BookProgress, BookRow, Between, CircleRow, H1, H2, LinkButton, Meta, Num, PRESS_SCALE, Screen, SecondaryButton, SectionTitle, Txt } from '@/components';
import { loadCircles, useCircles } from '@/data/circles';
import { useStore } from '@/data/store';
import { online } from '@/data/supabase';
import { chaseLabel, Circle, endedLabel, endsLabel, groupCircles, hasEnded, pointsLabel, readersLabel, splitJoined, whenLabel } from '@/domain/circles';
import { dayKey } from '@/domain/dates';
import { useRanking } from '@/hooks/useRanking';
import { space } from '@/theme';

export default function Challenges() {
  const { circles, ended, failed } = useCircles();
  const books = useStore((s) => s.books);
  const shelf = useStore((s) => s.shelf);
  if (!online) return <Redirect href="/" />;

  const today = dayKey();
  const finishedBooks = Object.values(shelf).filter((e) => e.status === 'done' && books[e.bookId]).map((e) => books[e.bookId]);
  const { going, over } = splitJoined([...(circles ?? []), ...ended], finishedBooks, today);
  const g = groupCircles(circles?.filter((c) => !c.joined && !hasEnded(c, today)) ?? [], Object.values(books), today);
  const open = [...g.mine, ...g.running, ...g.soon];

  return (
    <Screen gap={18} style={{ paddingBottom: space.tabs }}>
      <View>
        <H1 size={34}>التحديات</H1>
        <Meta size={15}>قرّاء على نفس الكتاب، بنفس الوقت.</Meta>
      </View>

      {going.map((c) => <JoinedCircle key={c.id} circle={c} />)}

      {open.length ? (
        <View style={{ gap: 14, marginTop: 6 }}>
          <SectionTitle title={going.length ? 'حلقات ثانية' : 'انضم لحلقة'} action={<LinkButton label="تصفّح الكل" onPress={() => router.push('/circles')} />} />
          {open.slice(0, 5).map((c) => <CircleRow key={c.id} circle={c} />)}
        </View>
      ) : null}
      {over.length ? (
        <View style={{ gap: 14, marginTop: 6 }}>
          <View>
            <H2>حلقاتك المنتهية</H2>
            <Meta size={15}>محفوظة لك، وترجع لنقاشاتها متى ما بغيت.</Meta>
          </View>
          {over.map((c) => (
            <BookRow key={c.id} book={c} onPress={() => router.push({ pathname: '/circles/[id]', params: { id: c.id } })}
              meta={`${readersLabel(c.readers)} · ${hasEnded(c, today) ? endedLabel(c.ends_on) : 'خلّصت الكتاب، والنقاش مستمر'}`} />
          ))}
        </View>
      ) : null}
      {!circles && !failed ? <Meta size={15}>نجيب الحلقات…</Meta> : null}
      {circles && !circles.some((c) => !c.invite_code) ? <Meta size={15}>ما فيه حلقات عامة الحين. ارجع لنا قريب.</Meta> : null}
      {failed ? (
        <View style={{ gap: 12 }}>
          <Meta size={15}>{circles ? 'ما قدرنا نحدّث الحلقات. هذي آخر نسخة عندك.' : 'ما قدرنا نجيب الحلقات. تأكد من النت وجرّب مرة ثانية.'}</Meta>
          <SecondaryButton label="جرّب مرة ثانية" onPress={() => void loadCircles(true)} />
        </View>
      ) : null}

      <View style={{ gap: 12, marginTop: 10 }}>
        <View>
          <H2>أحلى مع أصدقائك</H2>
          <Meta size={15}>سوّ حلقة خاصة على كتاب تختاره، وأرسل رابطها لأصدقائك.</Meta>
        </View>
        <SecondaryButton label="سوّ حلقة خاصة" onPress={() => router.push('/circles/new')} />
        <LinkButton label="عندي رمز دعوة" onPress={() => router.push('/join')} style={{ alignSelf: 'center' }} />
      </View>
    </Screen>
  );
}

/** A circle you are in: your place, how far you are, and who is just ahead. */
function JoinedCircle({ circle: c }: { circle: Circle }) {
  const { ranking } = useRanking(c.id, true);
  const me = ranking?.find((s) => s.is_me);
  const today = dayKey();
  const started = c.starts_on <= today;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/circles/[id]', params: { id: c.id } })}
      style={({ pressed }) => ({ transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
      <BookPanel book={c} style={{ gap: 12 }}>
        <Txt size={14} weight={600} color={c.ink}>{c.invite_code ? 'حلقة خاصة' : 'حلقة'} · {started ? endsLabel(c.ends_on, today) : whenLabel(c.starts_on, today)}</Txt>
        <Between style={{ alignItems: 'flex-end' }}>
          <Txt head size={28} weight={800} lh={1.45} color={c.ink} style={{ flex: 1 }}>{c.title}</Txt>
          {me && started ? <Num size={40} color={c.ink}>{me.rank}</Num> : null}
        </Between>
        <Txt size={15} weight={600} color={c.ink}>
          {me && started ? `مركزك ${me.rank} من ${c.readers} · ${pointsLabel(me.points)}` : readersLabel(c.readers)}
        </Txt>
        {me ? <BookProgress value={(me.page / c.pages) * 100} ink={c.ink} /> : null}
        {ranking && started && chaseLabel(ranking) ? <Txt size={14} color={c.ink}>{chaseLabel(ranking)}</Txt> : null}
      </BookPanel>
    </Pressable>
  );
}
