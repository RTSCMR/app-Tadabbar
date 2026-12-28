import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ReactNode, useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { agreeReply, blockReader, deleteReply, fetchReplies, fetchTopic, postReply, postTopicReply, ReplyError, reportReply, ReportReason } from '@/data/discussion';
import { TERMS_URL } from '@/data/links';
import { useStore } from '@/data/store';
import { ltr } from '@/domain/arabic';
import { agoLabel, Circle, readerName, repliesLabel, Reply } from '@/domain/circles';
import { dayKey } from '@/domain/dates';
import { useTheme } from '@/theme';
import { Avatar, Between, Card } from './Bits';
import { PrimaryButton, RowButton, SecondaryButton, TextButton } from './Buttons';
import { Dialog, Toast } from './Dialog';
import { Field } from './Field';
import { IconMore } from './Icons';
import { Screen } from './Screen';
import { IconButton } from './TopBar';
import { H3, Meta, Txt } from './Txt';

export const PROBLEM: Record<ReplyError, string> = {
  refused: 'ما نقدر ننشر كلام فيه رابط أو لفظ جارح. عدّله وأرسله.',
  tooMany: 'كتبت كثير هالساعة. ارجع بعد شوي.',
  closed: 'الحلقة انتهت، والنقاش صار للقراءة بس.',
  gone: 'هالنقاش ما عاد موجود.',
  failed: 'ما انرسل كلامك. تأكد من النت وجرّب مرة ثانية.',
};
const REASONS: [ReportReason, string][] = [['hurtful', 'كلام جارح'], ['spoiler', 'يحرق الكتاب'], ['spam', 'إعلان أو كلام مكرر']];

/** Stands in for words that give away a part the reader has not reached. */
export const COVERED = 'فيه شي ما وصلته من الكتاب.';

/** What readers agree to before the first thing they post. */
export function TermsBody() {
  const t = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <Meta size={15}>الردود يشوفها غيرك، فاتفقنا على هالشي:</Meta>
      <Meta size={15}>ما فيه إساءة ولا سب ولا تحرش ولا محتوى خادش أو كراهية، ولا إعلانات ولا روابط مزعجة.</Meta>
      <Meta size={15}>أي رد يخالف ينحذف، وصاحبه ممكن ينمنع من الحلقات. نراجع البلاغات خلال 24 ساعة.</Meta>
      <TextButton color={t.tx} onPress={() => { WebBrowser.openBrowserAsync(TERMS_URL).catch(() => {}); }}>اقرأ شروط الاستخدام كاملة</TextButton>
    </View>
  );
}

interface ComposerProps {
  circle: Circle;
  label: string;
  placeholder: string;
  button?: string;
  note: string;
  /** Lets the writer say it gives the book away. Stations do not need it: they open at their page. */
  canSpoil?: boolean;
  /** Gives back what went wrong, or null once it is sent. */
  send: (text: string, spoils: boolean) => Promise<ReplyError | null>;
}

/** Where a reader writes to a circle. */
export function Composer({ circle, label, placeholder, button = 'أرسل', note, canSpoil, send }: ComposerProps) {
  const [text, setText] = useState('');
  const [spoils, setSpoils] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<ReplyError | null>(null);
  const [terms, setTerms] = useState(false);

  if (circle.ends_on < dayKey()) return <Meta size={15}>{PROBLEM.closed}</Meta>;

  const submit = async () => {
    // Apple asks readers to agree to the terms before they post anything others can see.
    if (!useStore.getState().termsAcceptedAt) { setTerms(true); return; }
    setBusy(true);
    setProblem(null);
    const e = await send(text.trim(), spoils);
    if (!e) { setText(''); setSpoils(false); }
    setProblem(e);
    setBusy(false);
  };

  return (
    <View style={{ gap: 10, marginTop: 6 }}>
      <Field label={label} value={text} onChangeText={(v) => { setText(v); setProblem(null); }} multiline maxLength={1000} placeholder={placeholder} />
      {canSpoil ? (
        <Between>
          <Meta style={{ flex: 1 }}>{spoils ? 'بيتغطى عن اللي ما وصلوا صفحتك.' : 'كلامك يكشف شي من الكتاب؟'}</Meta>
          <RowButton label="يحرق" on={spoils} accessibilityLabel="كلامي يحرق شي من الكتاب" onPress={() => setSpoils(!spoils)} />
        </Between>
      ) : null}
      {problem ? <Txt size={14} accessibilityRole="alert">{PROBLEM[problem]}</Txt> : null}
      <PrimaryButton label={busy ? 'لحظة…' : button} disabled={busy || !text.trim()} onPress={() => void submit()} />
      <Meta center>{note}</Meta>

      <Dialog visible={terms} title="قبل أول رد" cancel="رجوع" onCancel={() => setTerms(false)}
        confirm="أوافق، وأرسل" onConfirm={() => { useStore.getState().acceptTerms(); setTerms(false); void submit(); }}
        body={<TermsBody />} />
    </View>
  );
}

const SOURCE = {
  station: { load: fetchReplies, post: postReply },
  topic: { load: fetchTopic, post: postTopicReply },
};

/** A discussion with its replies and the box to add one: at a station, or an open one (`topic`), whose first entry is what opened it. `note`: that was a reader's note. */
export function Discussion({ kind, id, circle, head, note }: { kind: 'station' | 'topic'; id: string; circle: Circle; head: ReactNode; note?: boolean }) {
  const [entries, setEntries] = useState<Reply[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [about, setAbout] = useState<Reply | null>(null);
  const [asking, setAsking] = useState(false);
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    const r = await SOURCE[kind].load(id);
    if (r) setEntries(r);
    setFailed(!r);
  }, [kind, id]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- load sets state only after the request
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const opening = kind === 'topic' ? entries?.[0] : undefined;
  const replies = entries && (opening ? entries.slice(1) : entries);
  const gone = kind === 'topic' && !!entries && !opening;
  const first = kind === 'station' && !!entries && !entries.some((r) => r.is_me);
  const aboutOpening = !!about && about.id === opening?.id;
  const word = !aboutOpening ? 'رد' : note ? 'ملاحظة' : 'نقاش';
  const yours = !aboutOpening ? 'ردك' : note ? 'ملاحظتك' : 'نقاشك';

  const send = async (text: string, spoils: boolean) => {
    const e = await SOURCE[kind].post(id, text, spoils);
    if (!e) {
      if (first) setToast(`${ltr('+5')} نقاط في الحلقة`);
      await load();
    }
    return e;
  };
  const agree = async (r: Reply) => {
    const on = !r.agreed;
    const set = (v: boolean) => setEntries((l) => l && l.map((x) => (x.id === r.id ? { ...x, agreed: v, agrees: x.agrees + (v ? 1 : -1) } : x)));
    set(on);
    if (!(await agreeReply(r.id, on))) set(!on);
  };
  const act = async (work: Promise<boolean>, done: string) => {
    setAsking(false);
    const ok = await work;
    // Without what opened it there is no discussion to stay on.
    if (ok && aboutOpening && router.canGoBack()) { router.back(); return; }
    setToast(ok ? done : 'ما ضبطت هالمرة. جرّب مرة ثانية.');
    if (ok) await load();
  };
  const card = (r: Reply) => <ReplyCard key={r.id} reply={r} onAgree={() => void agree(r)} onMore={() => { setAbout(r); setAsking(true); }} />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Toast text={toast} />
      <Screen edges={['top', 'bottom']} gap={16}>
        {head}
        {opening ? card(opening) : null}
        {opening && replies?.length ? <H3 style={{ marginTop: 6 }}>{repliesLabel(replies.length)}</H3> : null}
        {replies?.map(card)}
        {replies && !replies.length && !gone ? <Meta size={15}>{circle.ends_on < dayKey() ? 'ما فيه ردود.' : 'ما فيه ردود للحين. ابدأ أنت.'}</Meta> : null}
        {gone ? <Meta size={15}>{PROBLEM.gone}</Meta> : null}
        {!entries && !failed ? <Meta size={15}>نجيب الردود…</Meta> : null}
        {failed ? (
          <View style={{ gap: 12 }}>
            <Meta size={15}>ما قدرنا نجيب الردود. تأكد من النت.</Meta>
            <SecondaryButton label="جرّب مرة ثانية" onPress={() => void load()} />
          </View>
        ) : null}

        {gone ? null : (
          <Composer circle={circle} label="ردك" placeholder="رأيك أو تجربتك…" canSpoil={kind === 'topic'} send={send}
            note={`${first ? `أول رد لك هنا بـ${ltr('5')} نقاط. ` : ''}${kind === 'topic' ? 'الردود يشوفها كل أعضاء الحلقة.' : 'الردود يشوفها أعضاء الحلقة اللي وصلوا.'} اختلف مع الرأي، مو مع صاحبه.`} />
        )}
      </Screen>

      <Dialog visible={asking} title={about?.is_me ? yours : `${word} ${about ? readerName(about) : ''}`} cancel="رجوع" onCancel={() => setAsking(false)}
        body={about ? (about.is_me ? (
          <View style={{ gap: 10 }}>
            {aboutOpening && replies?.length ? <Meta size={15}>وتنحذف كل الردود اللي تحت.</Meta> : null}
            <SecondaryButton label={aboutOpening ? `احذف ال${word}` : 'احذف ردي'} onPress={() => void act(deleteReply(about.id), 'انحذف ردك')} />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <Meta size={15}>بلّغنا وش المشكلة. ما عاد يطلع لك ال{word}، ونراجع البلاغ.</Meta>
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
  const [shown, setShown] = useState(false);
  const who = readerName(r);
  const covered = r.covered && !shown;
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
      {covered ? <Meta size={16}>{COVERED}</Meta> : <Txt size={16} lh={1.75}>{r.text}</Txt>}
      {covered ? (
        <View style={{ alignItems: 'flex-start' }}>
          <RowButton label="اعرضه" accessibilityLabel={`اعرض كلام ${who}، يكشف شي ما وصلته`} onPress={() => setShown(true)} />
        </View>
      ) : r.is_me ? (r.agrees ? <Meta>يتفقون معك: {r.agrees}</Meta> : null) : (
        <View style={{ alignItems: 'flex-start' }}>
          <RowButton label={r.agrees ? `أتفق · ${r.agrees}` : 'أتفق'} on={r.agreed} onPress={onAgree} accessibilityLabel={`أتفق مع ${who}، ${r.agrees}`} />
        </View>
      )}
    </Card>
  );
}
