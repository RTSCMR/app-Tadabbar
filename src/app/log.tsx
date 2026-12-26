import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, Platform, Pressable, View } from 'react-native';
import { Between, Card, Dialog, Field, H1, H2, H3, IconCamera, IconPhoto, LinkButton, Meta, PrimaryButton, Screen, SecondaryButton, Stepper, TextButton, TopBar, Txt } from '@/components';
import { deletePhoto, keepPhoto, photoSrc } from '@/data/photos';
import { useStore } from '@/data/store';
import { useBookCircles } from '@/hooks/useBookCircles';
import { ltr } from '@/domain/arabic';
import { checkSession } from '@/domain/session';
import { radius, useTheme } from '@/theme';

/** Every note is saved as 'private'. Sharing one in a circle is offered once the session is saved. */
interface Note { key: number; page: number; text: string; photoUri?: string }

export default function LogSession() {
  const t = useTheme();
  const params = useLocalSearchParams<{ minutes?: string; manual?: string }>();
  const manual = params.manual === '1';
  // A timed session may still be open on another book while this one is logged by hand.
  const bookId = useStore((s) => (manual ? s.currentBookId : s.active?.bookId ?? s.currentBookId));
  const book = useStore((s) => (bookId ? s.books[bookId] : undefined));
  const entry = useStore((s) => (bookId ? s.shelf[bookId] : undefined));
  const inCircle = useBookCircles(book).length > 0;
  const logSession = useStore((s) => s.logSession);

  const from = entry?.page ?? 0;
  const total = entry?.pages ?? 0;
  const [minutes, setMinutes] = useState(manual ? 20 : Math.max(1, Number(params.minutes) || 1));
  const [toPage, setToPage] = useState(Math.min(total, from + 10));
  const [notes, setNotes] = useState<Note[]>([{ key: 0, page: 0, text: '' }]);
  const [cameraIssue, setCameraIssue] = useState<{ key: number; denied: boolean } | null>(null);
  const [confirm, setConfirm] = useState<null | 'photo' | 'minutes' | 'pages'>(null);

  if (!book || !entry || !bookId) return null;
  const check = checkSession({ fromPage: from, toPage, minutes, totalPages: total });
  const upd = (key: number, p: Partial<Note>) => setNotes((ns) => ns.map((n) => (n.key === key ? { ...n, ...p } : n)));

  const attach = async (key: number, uri: string) => upd(key, { photoUri: await keepPhoto(uri) });

  // The camera permission is asked only now, when the reader taps "take a photo".
  const takePhoto = async (key: number) => {
    setCameraIssue(null);
    const perm = await ImagePicker.requestCameraPermissionsAsync().catch(() => null);
    if (!perm?.granted) { setCameraIssue({ key, denied: true }); return; }
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 }).catch(() => null);
    if (!r) { setCameraIssue({ key, denied: false }); return; }
    if (!r.canceled && r.assets[0]) await attach(key, r.assets[0].uri);
  };

  // The system photo picker needs no permission: the reader picks one photo and we only see that one.
  const choosePhoto = async (key: number) => {
    setCameraIssue(null);
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 }).catch(() => null);
    if (r && !r.canceled && r.assets[0]) await attach(key, r.assets[0].uri);
  };

  // A note is its words: a photo on its own is not saved, so say so before it is gone.
  const photoOnly = notes.filter((n) => n.photoUri && !n.text.trim());

  const save = (agreed: typeof confirm = null) => {
    if (check.error) return;
    if (!agreed && photoOnly.length) { setConfirm('photo'); return; }
    if (check.confirm && agreed !== check.confirm) { setConfirm(check.confirm); return; }
    setConfirm(null);
    photoOnly.forEach((n) => deletePhoto(n.photoUri));
    const res = logSession({ bookId, minutes, toPage, timed: !manual, notes: notes.map((n) => ({ ...n, visibility: 'private' as const, page: n.page || toPage })) });
    router.replace(res.finished ? { pathname: '/finish/[id]', params: { id: bookId } } : '/reward');
  };

  const jumps = [...[10, 20, 30].map((n) => ({ label: ltr(`+${n}`), to: Math.min(total, from + n), on: toPage - from === n && toPage !== total })),
    { label: 'خلّصته', to: total, on: toPage === total }];

  return (
    <Screen edges={['top', 'bottom']} gap={16}>
      <TopBar close />
      <View>
        <H1>سجّل جلستك</H1>
        <Meta size={15}>{book.title} · {manual ? 'تسجيل بدون مؤقت' : `${minutes} دقيقة`}</Meta>
      </View>

      {manual ? (
        <View style={{ gap: 8 }}>
          <H3 center>كم دقيقة قريت؟</H3>
          <Stepper label="الدقائق" value={minutes} onChange={setMinutes} step={5} min={1} max={600} />
        </View>
      ) : null}

      <View style={{ gap: 12, marginTop: 14, marginBottom: 12 }}>
        <H3 center>وصلت لأي صفحة؟</H3>
        <Stepper kind="big" label="الصفحة" value={toPage} onChange={setToPage} min={from} max={total} />
        <H3 weight={700} center>{ltr(`+${check.gain}`)} صفحة</H3>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {jumps.map((q) => (
            <Pressable key={q.label} accessibilityRole="button" accessibilityState={{ selected: q.on }} onPress={() => setToPage(q.to)}
              style={{ flex: 1, minHeight: 44, borderRadius: radius.control, backgroundColor: q.on ? t.inv : t.s2, alignItems: 'center', justifyContent: 'center' }}>
              <Txt size={15} weight={700} color={q.on ? t.invt : t.tx} center lh={1.4}>{q.label}</Txt>
            </Pressable>
          ))}
        </View>
        <Meta size={13} center>اضغط على الرقم وتقدر تكتبه</Meta>
      </View>

      <View>
        <H2>وش علق معك؟</H2>
        <Meta>من صفحة {from} إلى {toPage} · اختياري</Meta>
        {inCircle ? <Meta>تنحفظ لك، وبعد الحفظ تقدر تشاركها في الحلقة.</Meta> : null}
      </View>

      {notes.map((n, i) => (
        <Card key={n.key}>
          <Between>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Meta>صفحة</Meta>
              <Stepper kind="inline" label="صفحة الفائدة" value={n.page || toPage} onChange={(p) => upd(n.key, { page: p })} min={Math.min(from + 1, toPage)} max={toPage} />
            </View>
            {i > 0 ? <TextButton onPress={() => { deletePhoto(n.photoUri); setNotes((ns) => ns.filter((x) => x.key !== n.key)); }}>حذف</TextButton> : null}
          </Between>
          <Field multiline value={n.text} onChangeText={(text) => upd(n.key, { text })} placeholder="اكتبها بكلامك… جملة وحدة تكفي" accessibilityLabel="الفائدة" />
          {n.photoUri ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Image source={{ uri: photoSrc(n.photoUri) }} style={{ width: 44, height: 56, borderRadius: radius.inner }} accessibilityLabel="صورة الصفحة" />
              <Txt size={15} weight={600} style={{ flex: 1 }}>صورة صفحة {n.page || toPage}</Txt>
              <TextButton onPress={() => { deletePhoto(n.photoUri); upd(n.key, { photoUri: undefined }); }}>إزالة</TextButton>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <SecondaryButton outline label="صوّر الصفحة" icon={<IconCamera color={t.tx} />} onPress={() => takePhoto(n.key)} style={{ flex: 1 }} />
              <SecondaryButton outline label="من صورك" icon={<IconPhoto color={t.tx} />} onPress={() => choosePhoto(n.key)} style={{ flex: 1 }} />
            </View>
          )}
          {cameraIssue?.key === n.key ? (
            <View>
              <Meta>
                {cameraIssue.denied ? 'الكاميرا مقفلة لتدبّر. تقدر تفتحها من الإعدادات، أو تختار الصورة من صورك.' : 'ما قدرنا نفتح الكاميرا. جرّب تختار الصورة من صورك.'}
              </Meta>
              {cameraIssue.denied && Platform.OS !== 'web' ? <LinkButton label="افتح الإعدادات" onPress={() => { void Linking.openSettings(); }} /> : null}
            </View>
          ) : null}
        </Card>
      ))}
      <SecondaryButton label="+ شي ثاني من صفحة ثانية" onPress={() => setNotes((ns) => [...ns, { key: Date.now(), page: 0, text: '' }])} />

      {check.error === 'beyondBook' ? <Txt size={14} color={t.danger}>الكتاب {total} صفحة. عدّل الرقم أو عدد صفحات نسختك.</Txt> : null}
      <PrimaryButton label="احفظ الجلسة" onPress={() => save()} disabled={!!check.error} />

      <Dialog
        visible={!!confirm}
        title={confirm === 'photo' ? 'الصورة بدون كلام ما تنحفظ' : confirm === 'minutes' ? 'رقم كبير على وقت الجلسة، متأكد؟' : `${check.gain} صفحة في جلسة وحدة، متأكد؟`}
        body={confirm === 'photo' ? 'اكتب معها جملة وحدة، ولو قصيرة، وتنحفظ مع فوايدك.' : check.overCap ? `نحفظ صفحاتك كلها، بس اللي فوق الحد المعقول لوقت الجلسة ما تنحسب لك (${check.countable} من ${check.gain}).` : undefined}
        confirm={confirm === 'photo' ? 'احفظ بدون الصورة' : 'إيه، صح'}
        cancel={confirm === 'photo' ? 'أكتب جملة' : 'عدّل'}
        onConfirm={() => save(confirm)}
        onCancel={() => setConfirm(null)}
      />
    </Screen>
  );
}
