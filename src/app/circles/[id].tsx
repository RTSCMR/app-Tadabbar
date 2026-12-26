import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { Avatar, BookPanel, BookStop, CircleTrack, COVERED, Dialog, H2, H3, IconChevron, Meta, PRESS_SCALE, PrimaryButton, RankingList, Screen, SecondaryButton, TextButton, TopBar, Txt } from '@/components';
import { JoinError, joinWithBook, leaveCircle, useAccount } from '@/data/account';
import { fetchStations, useCircle } from '@/data/circles';
import { circleInviteMessage } from '@/data/invite';
import { useStore } from '@/data/store';
import { agoLabel, Circle, endedLabel, endsLabel, hasEnded, isCircleFor, nextStation, pagesLabel, readerName, readersLabel, repliesLabel, Station, Topic, whenLabel } from '@/domain/circles';
import { ltr } from '@/domain/arabic';
import { dayKey, shortDate } from '@/domain/dates';
import { useRanking } from '@/hooks/useRanking';
import { useTopics } from '@/hooks/useTopics';
import { radius, useTheme } from '@/theme';

export default function CircleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { circle, loaded, failed } = useCircle(id);
  const [stations, setStations] = useState<Station[] | null | 'loading'>('loading');
  const { ranking, failed: noRanking } = useRanking(id, !!circle?.joined);

  useEffect(() => {
    let open = true;
    // Again when the ranking changes: a new page may have opened a station.
    void fetchStations(id).then((s) => { if (open) setStations(s); });
    return () => { open = false; };
  }, [id, circle?.joined, ranking]);

  if (!circle) {
    return (
      <Screen edges={['top', 'bottom']}>
        <TopBar from="حلقة" />
        <Meta size={15}>
          {failed ? 'ما قدرنا نجيب الحلقة. تأكد من النت.' : loaded ? 'هالحلقة انتهت أو ما عادت موجودة.' : 'نجيب الحلقة…'}
        </Meta>
      </Screen>
    );
  }

  const today = dayKey();
  const started = circle.starts_on <= today;
  const ended = hasEnded(circle, today);
  const next = circle.joined && started && !ended && Array.isArray(stations) ? nextStation(stations, ranking?.find((s) => s.is_me)?.page) : null;
  return (
    <Screen edges={['top', 'bottom']} gap={18}>
      <TopBar from={`${circle.invite_code ? 'حلقة خاصة' : 'حلقة عامة'}${ended ? ' منتهية' : ''}`} />
      <BookPanel book={circle}>
        <Txt accessibilityRole="header" head size={36} weight={800} lh={1.45} color={circle.ink}>{circle.title}</Txt>
        <Txt size={16} color={circle.ink}>{circle.author}</Txt>
        <Txt head size={17} weight={700} color={circle.ink} style={{ marginTop: 34 }}>{readersLabel(circle.readers)}</Txt>
        <Txt size={15} lh={1.7} color={circle.ink}>{ended ? endedLabel(circle.ends_on) : `${whenLabel(circle.starts_on, today)} · ${started ? endsLabel(circle.ends_on, today) : `تنتهي ${shortDate(circle.ends_on)}`}`}</Txt>
        {circle.typical_page ? <Txt size={15} lh={1.7} color={circle.ink}>أغلب القرّاء حول صفحة {circle.typical_page}</Txt> : null}
        {ranking?.length ? <View style={{ marginTop: 16 }}><CircleTrack circle={circle} list={ranking} stations={Array.isArray(stations) ? stations : []} /></View> : null}
      </BookPanel>

      <Membership circle={circle} ended={ended} />

      {ranking?.length ? (
        <View style={{ gap: 10, marginTop: SECTION }}>
          <View>
            <H2 size={24}>{ended ? 'الترتيب النهائي' : 'الترتيب'}</H2>
            <Meta>{started ? 'الصفحة بنقطة، وأول رد في كل محطة بـ5. الصفحات فوق الحد المعقول ما تنحسب.' : `صفحاتك تبدأ تنحسب نقاط من ${shortDate(circle.starts_on)}.`}</Meta>
          </View>
          <RankingList list={ranking} />
        </View>
      ) : noRanking ? <Meta size={15}>ما قدرنا نجيب الترتيب. تأكد من النت.</Meta> : null}

      <View style={{ gap: 14, marginTop: SECTION }}>
        <H2 size={24}>محطات النقاش</H2>
        {stations === 'loading' ? <Meta size={15}>نجيب المحطات…</Meta>
          : !stations ? <Meta size={15}>ما قدرنا نجيب المحطات. تأكد من النت.</Meta>
            : !stations.length ? <Meta size={15}>ما فيه محطات لهالحلقة.</Meta>
              : (
                <View style={{ gap: 12 }}>
                  {stations.map((s) => <StationRow key={s.id} station={s} circle={circle} ended={ended} left={s.id === next?.id ? next.left : undefined} />)}
                </View>
              )}
      </View>

      <Topics circle={circle} />
      {circle.joined ? <Leave circle={circle} ended={ended} /> : null}
    </Screen>
  );
}

/** Added to the page's own gap, so each part of the page reads as its own. */
const SECTION = 22;

/** A station you reached is a filled box with the book's colour. One still ahead is an outline. `left` is set on the next one: the pages to it. */
function StationRow({ station: s, circle, ended, left }: { station: Station; circle: Circle; ended: boolean; left?: number }) {
  const t = useTheme();
  const sub = left ? `محطتك الجاية · باقي لك ${pagesLabel(left)}` : !s.unlocked ? `تنفتح لما توصل صفحة ${s.page}`
    : s.replies ? `مفتوحة · ${repliesLabel(s.replies)}` : ended ? 'مفتوحة · ما فيها ردود' : 'مفتوحة · ابدأ النقاش';
  const row = (
    <>
      <BookStop book={circle} page={s.page} pages={circle.pages} reached={s.unlocked} />
      <View style={{ flex: 1 }}>
        <H3>{s.title}</H3>
        <Meta weight={left ? 600 : 400} color={s.unlocked || left ? t.tx2 : t.mu}>{sub}{s.reached && !left ? ` · وصلها ${s.reached}` : ''}</Meta>
      </View>
    </>
  );
  const box = {
    flexDirection: 'row', gap: 14, alignItems: 'center', padding: 12, borderRadius: radius.control,
    borderWidth: 1.5, borderColor: s.unlocked ? t.s1 : left ? t.mu : t.ln2, backgroundColor: s.unlocked ? t.s1 : 'transparent',
  } as const;
  if (!circle.joined) return <View style={box}>{row}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`صفحة ${s.page}، ${s.title}، ${sub}`}
      onPress={() => router.push({ pathname: '/stations/[id]', params: { id: s.id, circle: circle.id } })}
      style={({ pressed }) => ({ ...box, transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
      {row}
      <IconChevron color={t.mu} />
    </Pressable>
  );
}

const SHOWN = 5;

/** What the members talk about outside the stations. Open to all of them, whatever page they are on. */
function Topics({ circle }: { circle: Circle }) {
  const { topics, failed } = useTopics(circle.id, circle.joined);
  const [all, setAll] = useState(false);
  const closed = circle.ends_on < dayKey();
  return (
    <View style={{ gap: 14, marginTop: SECTION }}>
      <View>
        <H2 size={24}>نقاشات القرّاء</H2>
        <Meta size={15}>{!circle.joined ? 'نقاشات الحلقة لأعضائها.' : closed ? 'كلام القرّاء عن الكتاب خارج المحطات.' : 'تكلّموا عن الكتاب بأي وقت، وين ما وصلتوا.'}</Meta>
      </View>
      {circle.joined && !topics ? <Meta size={15}>{failed ? 'ما قدرنا نجيب النقاشات. تأكد من النت.' : 'نجيب النقاشات…'}</Meta> : null}
      {topics && !topics.length ? <Meta size={15}>{closed ? 'ما فيه نقاشات لهالحلقة.' : 'ما فيه نقاشات للحين. ابدأ أنت.'}</Meta> : null}
      {topics?.length ? (
        <View style={{ gap: 4 }}>
          {topics.slice(0, all ? undefined : SHOWN).map((x) => <TopicRow key={x.id} topic={x} circle={circle} />)}
          {!all && topics.length > SHOWN ? <TextButton onPress={() => setAll(true)}>اعرض كل النقاشات</TextButton> : null}
        </View>
      ) : null}
      {circle.joined && !closed ? (
        <SecondaryButton label="افتح نقاش" onPress={() => router.push({ pathname: '/discussions/new', params: { circle: circle.id } })} />
      ) : null}
    </View>
  );
}

function TopicRow({ topic: x, circle }: { topic: Topic; circle: Circle }) {
  const t = useTheme();
  const who = readerName(x);
  const text = x.covered ? COVERED : x.text;
  const sub = x.replies ? `${repliesLabel(x.replies)} · آخرها ${agoLabel(x.last_at)}` : `${agoLabel(x.created_at)} · ما عليه ردود`;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`نقاش ${who}، ${text}، ${sub}`}
      onPress={() => router.push({ pathname: '/discussions/[id]', params: { id: x.id, circle: circle.id } })}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
      <Avatar letter={who.slice(0, 1)} size={40} strong={x.is_me} />
      <View style={{ flex: 1 }}>
        <Txt size={14} weight={700} numberOfLines={1}>{who}</Txt>
        <Txt size={16} lh={1.65} numberOfLines={2} color={x.covered ? t.mu : t.tx}>{text}</Txt>
        <Meta>{sub}</Meta>
      </View>
      <IconChevron color={t.mu} />
    </Pressable>
  );
}

const PROBLEM: Record<JoinError, string> = {
  full: 'الحلقة امتلت.',
  closed: 'هالحلقة ما عادت مفتوحة.',
  failed: 'ما ضبطت هالمرة. تأكد من النت وجرّب مرة ثانية.',
};

/** Sends the link that lets friends into a private circle. */
function Invite({ circle, Button }: { circle: Circle & { invite_code: string }; Button: typeof PrimaryButton }) {
  if (circle.readers >= circle.capacity) return <Meta center>الحلقة اكتملت، {readersLabel(circle.readers)}.</Meta>;
  return (
    <View style={{ gap: 6, marginBottom: 6 }}>
      <Button label="ادعُ ربعك" onPress={() => { Share.share({ message: circleInviteMessage(circle) }).catch(() => {}); }} />
      <Meta center>رمز الدعوة {ltr(circle.invite_code)} · تكفي {circle.capacity} قرّاء</Meta>
    </View>
  );
}

/** Join, or keep reading with the circle. */
function Membership({ circle, ended }: { circle: Circle; ended: boolean }) {
  const user = useAccount((s) => s.user);
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const { resumeBook, setCurrent } = useStore.getState();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<JoinError | null>(null);
  const mine = Object.values(shelf).find((e) => books[e.bookId] && isCircleFor(circle, books[e.bookId]));

  const join = async () => {
    if (!user) { router.push({ pathname: '/sign-in', params: { circle: circle.id } }); return; }
    setBusy(true);
    setProblem(null);
    setProblem(await joinWithBook(circle));
    setBusy(false);
  };
  const read = () => {
    if (!mine) return;
    if (mine.status === 'paused') resumeBook(mine.bookId); else setCurrent(mine.bookId);
    router.push('/session');
  };

  const alone = circle.readers < 2;
  const InviteButton = alone ? PrimaryButton : SecondaryButton;
  const invite = circle.invite_code && !ended ? <Invite circle={{ ...circle, invite_code: circle.invite_code }} Button={InviteButton} /> : null;
  const ReadButton = circle.invite_code && alone ? SecondaryButton : PrimaryButton;
  return (
    <View style={{ gap: 10 }}>
      {alone ? invite : null}
      {!circle.joined ? (
        <>
          <PrimaryButton label={busy ? 'لحظة…' : 'انضم للحلقة'} disabled={busy} onPress={() => void join()} />
          {!user ? <Meta center>تحتاج حساب عشان تنضم.</Meta> : <Meta center>{mine ? '' : 'ونضيف الكتاب لمكتبتك. '}أعضاء الحلقة يشوفون اسمك وصفحتك في هالكتاب.</Meta>}
        </>
      ) : (
        <>
          {mine && mine.status !== 'done' ? <ReadButton label={mine.page ? `كمّل من صفحة ${mine.page}` : 'ابدأ القراءة'} onPress={read} /> : null}
          {ended ? <Meta center>الحلقة انتهت، ونقاشاتها محفوظة لك هنا للقراءة.</Meta>
            : mine?.status === 'done' ? <Meta center>خلّصت كتابها، والنقاش مفتوح لك لين تنتهي وبعدها للقراءة.</Meta> : null}
        </>
      )}
      {alone ? null : invite}
      {problem ? <Meta center>{PROBLEM[problem]}</Meta> : null}
    </View>
  );
}

/** The way out, at the very end of the page: far from the buttons you came for. */
function Leave({ circle, ended }: { circle: Circle; ended: boolean }) {
  const [askLeave, setAskLeave] = useState(false);
  const [failed, setFailed] = useState(false);
  const alone = circle.readers < 2;

  const leave = async () => {
    setAskLeave(false);
    const left = await leaveCircle(circle.id);
    setFailed(!left);
    // A private or ended circle is gone from the reader's list, so there is no page to stay on.
    if (left && (circle.invite_code || ended)) { if (router.canGoBack()) router.back(); else router.replace('/challenges'); }
  };
  return (
    <View style={{ marginTop: SECTION }}>
      <TextButton onPress={() => setAskLeave(true)}>{ended ? 'احذفها من حلقاتي' : 'اطلع من الحلقة'}</TextButton>
      {failed ? <Meta center>{PROBLEM.failed}</Meta> : null}
      <Dialog visible={askLeave} title={ended ? 'تحذف الحلقة من عندك؟' : 'تطلع من الحلقة؟'} body={ended ? 'ما تقدر ترجع لها ولا لنقاشاتها بعد كذا. كتابك وجلساتك تبقى عندك.' : circle.invite_code && alone ? 'أنت آخر واحد فيها، فلو طلعت تنحذف الحلقة. كتابك وجلساتك تبقى عندك.'
          : `كتابك وجلساتك تبقى عندك، وتقدر ترجع ${circle.invite_code ? 'برابط الدعوة' : 'تنضم'} لو باقي فيها مكان.`}
        confirm={ended ? 'احذفها' : 'اطلع'} cancel={ended ? 'لا، خلّها' : 'لا، ببقى'} onCancel={() => setAskLeave(false)} onConfirm={() => void leave()} />
    </View>
  );
}
