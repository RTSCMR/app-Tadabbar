import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { syncChanges } from '@/data/account';
import { shareNote, ReplyError } from '@/data/discussion';
import { useStore } from '@/data/store';
import type { Book, Faida } from '@/data/types';
import { agoLabel, Circle, hasEnded, readerName, ReaderNote, repliesLabel } from '@/domain/circles';
import { dayKey } from '@/domain/dates';
import { useBookCircles } from '@/hooks/useBookCircles';
import { useNotes } from '@/hooks/useTopics';
import { space, useTheme } from '@/theme';
import { Between, Card } from './Bits';
import { LinkButton, RowButton, SecondaryButton, TextButton } from './Buttons';
import { DeleteNote } from './DeleteNote';
import { Dialog } from './Dialog';
import { PROBLEM, TermsBody } from './Discussion';
import { IconChevron } from './Icons';
import { PRESS_SCALE } from './Motion';
import { H2, H3, Meta, Num, Txt } from './Txt';

/** The server's limit on anything written in a circle. */
const MAX = 1000;

/** A saved note cannot be edited, so it stays with its reader. */
const SHARE_PROBLEM: Record<ReplyError, string> = {
  ...PROBLEM,
  refused: 'ما نقدر ننشر كلام فيه رابط أو لفظ جارح. ملاحظتك باقية عندك.',
  tooMany: 'شاركت كثير هالساعة. ارجع بعد شوي.',
  closed: 'الحلقة انتهت. ملاحظتك باقية عندك.',
  failed: 'ما وصلت ملاحظتك للحلقة. تأكد من النت وجرّب مرة ثانية.',
};

const circleName = (c: Circle) => (c.invite_code ? `الحلقة الخاصة${c.owner_name ? ` · ${c.owner_name}` : ''}` : 'الحلقة العامة');

/** Offers one of the reader's own notes to their circle. Nothing shows when they are in no circle for its book. */
export function ShareNote({ note, book }: { note: Faida; book: Book }) {
  const circles = useBookCircles(book);
  const pages = useStore((s) => s.shelf[book.id]?.pages ?? book.pages);
  const agreed = useStore((s) => !!s.termsAcceptedAt);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<ReplyError | null>(null);

  if (note.visibility === 'circle') return <Meta>شاركتها في الحلقة ✓</Meta>;
  if (!circles.length) return null;
  if (note.text.length > MAX) return <Meta>طويلة على الحلقة، أقصى حد {MAX} حرف.</Meta>;

  const share = async (c: Circle) => {
    const s = useStore.getState();
    if (!agreed) s.acceptTerms();
    setAsking(false);
    setBusy(true);
    setProblem(null);
    // The account has the note first, so deleting it later, from any phone, reaches the circle too.
    const e = (await syncChanges()) ? await shareNote(c.id, note, pages) : 'failed';
    if (!e) s.markShared(note.id);
    setProblem(e);
    setBusy(false);
  };
  const only = circles.length === 1 ? circles[0] : null;

  return (
    <View style={{ gap: 8 }}>
      {problem ? <Txt size={14} accessibilityRole="alert">{SHARE_PROBLEM[problem]}</Txt> : null}
      <View style={{ alignItems: 'flex-start' }}>
        <RowButton label={busy ? 'لحظة…' : 'شاركها في الحلقة'} disabled={busy} onPress={() => setAsking(true)} />
      </View>
      <Dialog visible={asking} title={only ? 'تشاركها في الحلقة؟' : 'في أي حلقة تشاركها؟'} cancel="خلّها لي" onCancel={() => setAsking(false)}
        confirm={only ? (agreed ? 'شاركها' : 'أوافق، وشاركها') : undefined} onConfirm={only ? () => void share(only) : undefined}
        body={(
          <View style={{ gap: 10 }}>
            <Meta size={15}>يشوفها أعضاء الحلقة باسمك ويردون عليها. واللي ما وصل صفحتها تطلع له مغطاة.{note.photoUri ? ' صورة الصفحة تبقى عندك.' : ''}</Meta>
            {agreed ? null : <TermsBody />}
            {only ? null : circles.map((c) => <SecondaryButton key={c.id} label={circleName(c)} onPress={() => void share(c)} />)}
          </View>
        )} />
    </View>
  );
}

/** What the reader wrote in the session they just saved. */
export function SessionNotes({ ids, book }: { ids: string[]; book: Book }) {
  const faidas = useStore((s) => s.faidas);
  return faidas.filter((f) => ids.includes(f.id)).map((note) => (
    <Card key={note.id} tint style={{ gap: 8 }}>
      <Between>
        <H3 size={15} style={{ flex: 1 }}>فائدتك · صفحة {note.page}</H3>
        <DeleteNote note={note} />
        <LinkButton label="أرسلها" onPress={() => { Share.share({ message: `«${note.text}»\n— ${book.title}، صفحة ${note.page}\n\nمن تدبّر` }).catch(() => {}); }} />
      </Between>
      <Txt size={16} lh={1.75}>{note.text}</Txt>
      <ShareNote note={note} book={book} />
    </Card>
  ));
}

const SHOWN = 4;

/** The notes readers chose to share after their sessions. */
export function CircleNotes({ circle }: { circle: Circle }) {
  const { notes, failed } = useNotes(circle.id, circle.joined);
  const [all, setAll] = useState(false);
  const closed = hasEnded(circle, dayKey());
  return (
    <View style={{ gap: 14, marginTop: space.section }}>
      <View>
        <H2 size={24}>ملاحظات القرّاء</H2>
        <Meta size={15}>{!circle.joined ? 'ملاحظات الحلقة لأعضائها.' : closed ? 'اللي علق مع القرّاء من الكتاب.' : 'اكتب ملاحظتك لما تنهي جلستك، وشاركها هنا لو ودّك.'}</Meta>
      </View>
      {circle.joined && !notes ? <Meta size={15}>{failed ? 'ما قدرنا نجيب الملاحظات. تأكد من النت.' : 'نجيب الملاحظات…'}</Meta> : null}
      {notes && !notes.length ? <Meta size={15}>{closed ? 'ما فيه ملاحظات لهالحلقة.' : 'ما فيه ملاحظات للحين.'}</Meta> : null}
      {notes?.length ? (
        <View style={{ gap: 4 }}>
          {notes.slice(0, all ? undefined : SHOWN).map((n) => <NoteRow key={n.id} note={n} circle={circle} />)}
          {!all && notes.length > SHOWN ? <TextButton onPress={() => setAll(true)}>اعرض كل الملاحظات</TextButton> : null}
        </View>
      ) : null}
    </View>
  );
}

function NoteRow({ note: n, circle }: { note: ReaderNote; circle: Circle }) {
  const t = useTheme();
  const who = readerName(n);
  const text = n.covered ? `تنكشف لك لما توصل صفحة ${n.page}.` : n.text;
  const sub = `${who} · ${agoLabel(n.created_at)}${n.replies ? ` · ${repliesLabel(n.replies)}` : ''}`;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`ملاحظة على صفحة ${n.page}، ${text}، ${sub}`}
      onPress={() => router.push({ pathname: '/discussions/[id]', params: { id: n.id, circle: circle.id, page: String(n.page) } })}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 14, alignItems: 'flex-start', paddingVertical: 10, transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
      <View style={{ width: 54, alignItems: 'center', paddingTop: 6, paddingBottom: 8, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, backgroundColor: circle.cover }}>
        <Txt size={12} weight={600} lh={1.4} color={circle.ink}>صفحة</Txt>
        <Num size={20} color={circle.ink}>{n.page}</Num>
      </View>
      <View style={{ flex: 1 }}>
        <Txt size={16} lh={1.7} numberOfLines={4} color={n.covered ? t.mu : t.tx}>{text}</Txt>
        <Meta>{sub}</Meta>
      </View>
      <View style={{ alignSelf: 'center' }}><IconChevron color={t.mu} /></View>
    </Pressable>
  );
}
