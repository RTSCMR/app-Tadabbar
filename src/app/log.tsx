import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, Platform, Pressable, View } from 'react-native';
import { Dialog, Field, PrimaryButton, Screen, Stepper, TextButton, TopBar, Txt } from '@/components';
import { deletePhoto, keepPhoto, photoSrc } from '@/data/photos';
import { useStore } from '@/data/store';
import { checkSession } from '@/domain/session';
import { radius, useTheme } from '@/theme';

/** Notes are private to this device in this version, so every one is saved as 'private'. */
interface Note { key: number; page: number; text: string; photoUri?: string }

export default function LogSession() {
  const t = useTheme();
  const params = useLocalSearchParams<{ minutes?: string; manual?: string }>();
  const manual = params.manual === '1';
  const bookId = useStore((s) => s.active?.bookId ?? s.currentBookId);
  const book = useStore((s) => (bookId ? s.books[bookId] : undefined));
  const entry = useStore((s) => (bookId ? s.shelf[bookId] : undefined));
  const logSession = useStore((s) => s.logSession);

  const from = entry?.page ?? 0;
  const total = entry?.pages ?? 0;
  const [minutes, setMinutes] = useState(manual ? 20 : Math.max(1, Number(params.minutes) || 1));
  const [toPage, setToPage] = useState(Math.min(total, from + 10));
  const [notes, setNotes] = useState<Note[]>([{ key: 0, page: 0, text: '' }]);
  const [choosing, setChoosing] = useState<number | null>(null);
  const [cameraIssue, setCameraIssue] = useState<{ key: number; denied: boolean } | null>(null);
  const [confirm, setConfirm] = useState<null | 'minutes' | 'pages'>(null);

  if (!book || !entry || !bookId) return null;
  const check = checkSession({ fromPage: from, toPage, minutes, totalPages: total });
  const upd = (key: number, p: Partial<Note>) => setNotes((ns) => ns.map((n) => (n.key === key ? { ...n, ...p } : n)));

  const attach = async (key: number, uri: string) => upd(key, { photoUri: await keepPhoto(uri) });

  // The camera permission is asked only now, when the reader taps "take a photo".
  const takePhoto = async (key: number) => {
    setChoosing(null);
    setCameraIssue(null);
    const perm = await ImagePicker.requestCameraPermissionsAsync().catch(() => null);
    if (!perm?.granted) { setCameraIssue({ key, denied: true }); return; }
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 }).catch(() => null);
    if (!r) { setCameraIssue({ key, denied: false }); return; }
    if (!r.canceled && r.assets[0]) await attach(key, r.assets[0].uri);
  };

  // The system photo picker needs no permission: the reader picks one photo and we only see that one.
  const choosePhoto = async (key: number) => {
    setChoosing(null);
    setCameraIssue(null);
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 }).catch(() => null);
    if (r && !r.canceled && r.assets[0]) await attach(key, r.assets[0].uri);
  };

  const save = (force = false) => {
    if (check.error) return;
    if (!force && check.confirm) { setConfirm(check.confirm); return; }
    setConfirm(null);
    const res = logSession({ bookId, minutes, toPage, timed: !manual, notes: notes.map((n) => ({ ...n, visibility: 'private' as const, page: n.page || toPage })) });
    router.replace(res.finished ? { pathname: '/finish/[id]', params: { id: bookId } } : '/reward');
  };

  return (
    <Screen edges={['top', 'bottom']} gap={22}>
      <TopBar close />
      <View style={{ gap: 2 }}>
        <Txt size={30} weight={700} lh={1.35}>سجّل جلستك</Txt>
        <Txt size={14} color={t.mu}>{book.title} · {manual ? 'تسجيل بدون مؤقت' : `${minutes} دقيقة`}</Txt>
      </View>

      {manual ? (
        <View style={{ gap: 10 }}>
          <Txt size={15} weight={700}>كم دقيقة قريت؟</Txt>
          <Stepper label="الدقائق" value={minutes} onChange={setMinutes} step={5} min={1} max={600} />
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        <Txt size={15} weight={700}>وصلت لأي صفحة؟</Txt>
        <Stepper big label="الصفحة" value={toPage} onChange={setToPage} min={from} max={total} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[10, 20, 30].map((n) => {
            const on = toPage - from === n && toPage !== total;
            return (
              <Pressable key={n} onPress={() => setToPage(Math.min(total, from + n))}
                style={{ flex: 1, height: 40, borderRadius: 12, backgroundColor: on ? t.am : t.s2, alignItems: 'center', justifyContent: 'center' }}>
                <Txt size={14} weight={700} color={on ? t.onam : t.tx} center lh={1.2}>+{n}</Txt>
              </Pressable>
            );
          })}
          <Pressable onPress={() => setToPage(total)}
            style={{ flex: 1.3, height: 40, borderRadius: 12, backgroundColor: toPage === total ? t.am : t.s2, alignItems: 'center', justifyContent: 'center' }}>
            <Txt size={14} weight={700} color={toPage === total ? t.onam : t.tx} center lh={1.2}>خلّصته</Txt>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={14} weight={800} color={t.amt}>+{check.gain} صفحة</Txt>
          <Txt size={13} color={t.mu}>اضغط على الرقم وتقدر تكتبه</Txt>
        </View>
      </View>

      <View style={{ gap: 2 }}>
        <Txt size={20} weight={700} lh={1.35}>وش علق معك؟</Txt>
        <Txt size={13} color={t.mu}>من صفحة {from} إلى {toPage} · اختياري</Txt>
      </View>

      {notes.map((n, i) => (
        <View key={n.key} style={{ gap: 10, backgroundColor: t.s1, borderRadius: radius.card, borderWidth: 1, borderColor: t.ln, padding: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Txt size={13} weight={700} color={t.mu}>صفحة</Txt>
            <View style={{ flex: 1 }}>
              <Stepper label="صفحة الفائدة" value={n.page || toPage} onChange={(p) => upd(n.key, { page: p })} min={Math.min(from + 1, toPage)} max={toPage} />
            </View>
            {i > 0 ? <TextButton onPress={() => { deletePhoto(n.photoUri); setNotes((ns) => ns.filter((x) => x.key !== n.key)); }}><Txt size={13} weight={700} color={t.danger}>حذف</Txt></TextButton> : null}
          </View>
          <Field multiline value={n.text} onChangeText={(text) => upd(n.key, { text })} placeholder="اكتبها بكلامك… جملة وحدة تكفي" accessibilityLabel="الفائدة" />
          {n.photoUri ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Image source={{ uri: photoSrc(n.photoUri) }} style={{ width: 48, height: 64, borderRadius: 4 }} accessibilityLabel="صورة الصفحة" />
              <Txt size={13} style={{ flex: 1 }}>صورة صفحة {n.page || toPage}</Txt>
              <TextButton onPress={() => { deletePhoto(n.photoUri); upd(n.key, { photoUri: undefined }); }}><Txt size={13} weight={700} color={t.mu}>إزالة</Txt></TextButton>
            </View>
          ) : choosing === n.key ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}>
              <TextButton onPress={() => takePhoto(n.key)}>صوّر الصفحة</TextButton>
              <TextButton onPress={() => choosePhoto(n.key)}>من صورك</TextButton>
              <TextButton onPress={() => setChoosing(null)}><Txt size={14} weight={700} color={t.mu}>إلغاء</Txt></TextButton>
            </View>
          ) : (
            <TextButton onPress={() => setChoosing(n.key)}>{`+ صورة الصفحة ${n.page || toPage}`}</TextButton>
          )}
          {cameraIssue?.key === n.key ? (
            <View style={{ gap: 2 }}>
              <Txt size={13} color={t.mu}>
                {cameraIssue.denied ? 'الكاميرا مقفلة لتدبّر. تقدر تفتحها من الإعدادات، أو تختار الصورة من صورك.' : 'ما قدرنا نفتح الكاميرا. جرّب تختار الصورة من صورك.'}
              </Txt>
              {cameraIssue.denied && Platform.OS !== 'web' ? <TextButton onPress={() => Linking.openSettings()}>افتح الإعدادات</TextButton> : null}
            </View>
          ) : null}
        </View>
      ))}
      <TextButton onPress={() => setNotes((ns) => [...ns, { key: Date.now(), page: 0, text: '' }])}>+ شي ثاني من صفحة ثانية</TextButton>

      {check.error === 'beyondBook' ? <Txt size={13} color={t.danger}>الكتاب {total} صفحة. عدّل الرقم أو عدد صفحات نسختك.</Txt> : null}
      <PrimaryButton label="احفظ الجلسة" onPress={() => save()} disabled={!!check.error} />

      <Dialog
        visible={!!confirm}
        title={confirm === 'minutes' ? 'رقم كبير على وقت الجلسة، متأكد؟' : `${check.gain} صفحة في جلسة وحدة، متأكد؟`}
        body={check.overCap ? `نحفظ صفحاتك كلها، بس اللي فوق الحد المعقول لوقت الجلسة ما تنحسب لك (${check.countable} من ${check.gain}).` : undefined}
        confirm="إيه، صح"
        cancel="عدّل"
        onConfirm={() => save(true)}
        onCancel={() => setConfirm(null)}
      />
    </Screen>
  );
}
