import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import {
  Avatar, Between, BookPanel, Card, Dialog, Field, H1, H2, IconButton, IconMore, Meta, PrimaryButton, Progress, RowButton, Screen, SecondaryButton, TextButton, Toast, TopBar, Txt,
} from '@/components';
import { sync } from '@/data/account';
import { fetchStations, useCircles } from '@/data/circles';
import { TERMS_URL } from '@/data/links';
import { agreeReply, blockReader, deleteReply, fetchReplies, postReply, ReplyError, reportReply, ReportReason } from '@/data/discussion';
import { useStore } from '@/data/store';
import { ltr } from '@/domain/arabic';
import { agoLabel, Circle, isCircleFor, pagesLabel, readerName, Reply, Station } from '@/domain/circles';
import { useTheme } from '@/theme';

const PROBLEM: Record<ReplyError, string> = {
  refused: 'ما نقدر ننشر رد فيه رابط أو كلام جارح. عدّله وأرسله.',
  tooMany: 'كتبت ردود كثيرة هالساعة. ارجع بعد شوي.',
  closed: 'الحلقة انتهت، والنقاش صار للقراءة بس.',
  failed: 'ما انرسل ردك. تأكد من النت وجرّب مرة ثانية.',
};
const REASONS: [ReportReason, string][] = [['hurtful', 'كلام جارح'], ['spoiler', 'يحرق الكتاب'], ['spam', 'إعلان أو كلام مكرر']];

/** The discussion at one station. It opens when the reader reaches its page, so nobody spoils the book for anyone. */
export default function StationScreen() {
  const { id, circle: circleId } = useLocalSearchParams<{ id: string; circle: string }>();
  const { circles, failed } = useCircles();
  const circle = circles?.find((c) => c.id === circleId);
  const [stations, setStations] = useState<Station[] | null | 'loading'>('loading');
  useEffect(() => {
    let open = true;
    // Your latest page may still be on its way to the server, and it decides whether the station is open.
    void sync().then(() => fetchStations(circleId)).then((s) => { if (open) setStations(s); });
    return () => { open = false; };
  }, [circleId]);

  const list = Array.isArray(stations) ? stations : [];
  const index = list.findIndex((s) => s.id === id);
  const station = list[index];
  if (!circle || !station) {
    const waiting = stations === 'loading' || (!circles && !failed);
    return (
      <Screen edges={['top', 'bottom']}>
        <TopBar from="محطة نقاش" />
        <Meta size={15}>{waiting ? 'نجيب النقاش…' : stations && circles ? 'هالمحطة ما عادت موجودة.' : 'ما قدرنا نجيب النقاش. تأكد من النت.'}</Meta>
      </Screen>
    );
  }
  const head = (
    <>
      <TopBar from={`${circle.title} · محطة ${index + 1} من ${list.length}`} />
      <View>
        <Meta size={15}>صفحة {station.page}{station.reached ? ` · وصلها ${station.reached} من ${circle.readers}` : ''}</Meta>
        <H1 size={32}>{station.title}</H1>
      </View>
    </>
  );
  return station.unlocked
    ? <Discussion head={head} circle={circle} station={station} />
    : <Screen edges={['top', 'bottom']} gap={18}>{head}<Locked circle={circle} station={station} /></Screen>;
}

function Locked({ circle, station }: { circle: Circle; station: Station }) {
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const { setCurrent, resumeBook } = useStore.getState();
  const mine = Object.values(shelf).find((e) => books[e.bookId] && isCircleFor(circle, books[e.bookId]));
  // Stations are in the circle's edition; the reader's own copy may have more or fewer pages.
  const page = mine ? Math.min(circle.pages, Math.round((mine.page * circle.pages) / mine.pages)) : 0;
  const left = Math.max(1, station.page - page);
  const read = () => {
    if (!mine) return;
    if (mine.status === 'paused') resumeBook(mine.bookId); else setCurrent(mine.bookId);
    router.push('/session');
  };
  return (
    <View style={{ gap: 16 }}>
      <View>
        <H2>{circle.joined ? `باقي لك ${pagesLabel(left)} وتدخل النقاش` : 'النقاش لأعضاء الحلقة'}</H2>
        <Meta size={15}>النقاش يتكلم عن اللي قبل صفحة {station.page}، عشان كذا ما ينفتح لك قبل ما توصلها.</Meta>
      </View>
      {circle.joined ? <Progress value={(page / station.page) * 100} /> : null}
      {circle.joined && mine && mine.status !== 'done' ? <PrimaryButton label={mine.page ? `كمّل من صفحة ${mine.page}` : 'ابدأ القراءة'} onPress={read} /> : null}
    </View>
  );
}

function Discussion({ head, circle, station }: { head: React.ReactNode; circle: Circle; station: Station }) {
  const t = useTheme();
  const [replies, setReplies] = useState<Reply[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<ReplyError | null>(null);
  const [about, setAbout] = useState<Reply | null>(null);
  const [asking, setAsking] = useState(false);
  const [toast, setToast] = useState('');
  const [terms, setTerms] = useState(false);

  const load = useCallback(async () => {
    const r = await fetchReplies(station.id);
    if (r) setReplies(r);
    setFailed(!r);
  }, [station.id]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- load sets state only after the request
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const first = !!replies && !replies.some((r) => r.is_me);
  const send = async () => {
    // Apple asks readers to agree to the terms before they post anything others can see.
    if (!useStore.getState().termsAcceptedAt) { setTerms(true); return; }
    setBusy(true);
    setProblem(null);
    const e = await postReply(station.id, text.trim());
    if (!e) {
      setText('');
      if (first) setToast(`${ltr('+5')} نقاط في الحلقة`);
      await load();
    }
    setProblem(e);
    setBusy(false);
  };
  const agree = async (r: Reply) => {
    const on = !r.agreed;
    const set = (v: boolean) => setReplies((l) => l && l.map((x) => (x.id === r.id ? { ...x, agreed: v, agrees: x.agrees + (v ? 1 : -1) } : x)));
    set(on);
    if (!(await agreeReply(r.id, on))) set(!on);
  };
  const act = async (work: Promise<boolean>, done: string) => {
    setAsking(false);
    const ok = await work;
    setToast(ok ? done : 'ما ضبطت هالمرة. جرّب مرة ثانية.');
    if (ok) await load();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Toast text={toast} />
      <Screen edges={['top', 'bottom']} gap={16}>
        {head}
        <BookPanel book={circle} style={{ gap: 8 }}>
          <Txt size={14} weight={700} color={circle.ink}>سؤال المحطة</Txt>
          <Txt head size={20} weight={600} lh={1.7} color={circle.ink}>{station.question}</Txt>
        </BookPanel>

        {replies?.map((r) => (
          <ReplyCard key={r.id} reply={r} onAgree={() => void agree(r)} onMore={() => { setAbout(r); setAsking(true); }} />
        ))}
        {replies && !replies.length ? <Meta size={15}>ما فيه ردود للحين. ابدأ أنت.</Meta> : null}
        {!replies && !failed ? <Meta size={15}>نجيب الردود…</Meta> : null}
        {failed ? (
          <View style={{ gap: 12 }}>
            <Meta size={15}>ما قدرنا نجيب الردود. تأكد من النت.</Meta>
            <SecondaryButton label="جرّب مرة ثانية" onPress={() => void load()} />
          </View>
        ) : null}

        <View style={{ gap: 10, marginTop: 6 }}>
          <Field label="ردك" value={text} onChangeText={(v) => { setText(v); setProblem(null); }} multiline maxLength={1000} placeholder="رأيك أو تجربتك…" />
          {problem ? <Txt size={14}>{PROBLEM[problem]}</Txt> : null}
          <PrimaryButton label={busy ? 'لحظة…' : 'أرسل'} disabled={busy || !text.trim()} onPress={() => void send()} />
          <Meta center>{first ? `أول رد لك هنا بـ${ltr('5')} نقاط. ` : ''}الردود يشوفها أعضاء الحلقة اللي وصلوا. اختلف مع الرأي، مو مع صاحبه.</Meta>
        </View>
      </Screen>

      <Dialog visible={terms} title="قبل أول رد" cancel="رجوع" onCancel={() => setTerms(false)}
        confirm="أوافق، وأرسل" onConfirm={() => { useStore.getState().acceptTerms(); setTerms(false); void send(); }}
        body={(
          <View style={{ gap: 10 }}>
            <Meta size={15}>الردود يشوفها غيرك، فاتفقنا على هالشي:</Meta>
            <Meta size={15}>ما فيه إساءة ولا سب ولا تحرش ولا محتوى خادش أو كراهية، ولا إعلانات ولا روابط مزعجة.</Meta>
            <Meta size={15}>أي رد يخالف ينحذف، وصاحبه ممكن ينمنع من الحلقات. نراجع البلاغات خلال 24 ساعة.</Meta>
            <TextButton color={t.tx} onPress={() => { WebBrowser.openBrowserAsync(TERMS_URL).catch(() => {}); }}>اقرأ شروط الاستخدام كاملة</TextButton>
          </View>
        )} />

      <Dialog visible={asking} title={about?.is_me ? 'ردك' : `رد ${about ? readerName(about) : ''}`} cancel="رجوع" onCancel={() => setAsking(false)}
        body={about ? (about.is_me ? (
          <SecondaryButton label="احذف ردي" onPress={() => void act(deleteReply(about.id), 'انحذف ردك')} />
        ) : (
          <View style={{ gap: 10 }}>
            <Meta size={15}>بلّغنا وش المشكلة. يختفي الرد عنك على طول ونراجعه.</Meta>
            {REASONS.map(([k, label]) => (
              <SecondaryButton key={k} label={label} onPress={() => void act(reportReply(about.id, k), 'وصلنا بلاغك')} />
            ))}
            <Meta size={15} style={{ marginTop: 6 }}>أو لا تشوفون ردود بعض أبدًا.</Meta>
            <SecondaryButton label={`احظر ${readerName(about)}`} onPress={() => void act(blockReader(about.user_id), 'انحظر. تقدر تلغي الحظر من صفحة «أنا»')} />
          </View>
        )) : null} />
    </KeyboardAvoidingView>
  );
}

function ReplyCard({ reply: r, onAgree, onMore }: { reply: Reply; onAgree: () => void; onMore: () => void }) {
  const t = useTheme();
  const who = readerName(r);
  return (
    <Card tint={r.is_me} style={{ gap: 8, paddingVertical: 14 }}>
      <Between>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar letter={who.slice(0, 1)} size={36} strong={r.is_me} />
          <Txt size={15} weight={700} numberOfLines={1} style={{ flexShrink: 1 }}>{who}</Txt>
          <Meta>{agoLabel(r.created_at)}</Meta>
        </View>
        <IconButton label={`خيارات رد ${who}`} fill="transparent" onPress={onMore}><IconMore color={t.mu} size={20} /></IconButton>
      </Between>
      <Txt size={16} lh={1.75}>{r.text}</Txt>
      {r.is_me ? (r.agrees ? <Meta>يتفقون معك: {r.agrees}</Meta> : null) : (
        <View style={{ alignItems: 'flex-start' }}>
          <RowButton label={r.agrees ? `أتفق · ${r.agrees}` : 'أتفق'} on={r.agreed} onPress={onAgree} accessibilityLabel={`أتفق مع ${who}، ${r.agrees}`} />
        </View>
      )}
    </Card>
  );
}
