import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BookCover, Field, IconCamera, IconClose, PrimaryButton, Screen, SecondaryButton, Stepper, TopBar, Txt,
} from '@/components';
import { findByIsbn, FoundBook, LookupError, searchBooks } from '@/data/booksApi';
import { CATALOG, coverFor } from '@/data/catalog';
import { useStore } from '@/data/store';
import { matchesQuery, parseIntInput } from '@/domain/arabic';
import { night, useTheme } from '@/theme';

type Step = 'search' | 'manual' | 'confirm' | 'scan';

export default function AddBook() {
  const t = useTheme();
  const addBook = useStore((s) => s.addBook);
  const shelf = useStore((s) => s.shelf);
  const [step, setStep] = useState<Step>('search');
  const [q, setQ] = useState('');
  const [remote, setRemote] = useState<FoundBook[]>([]);
  const [loading, setLoading] = useState(false);
  const [netError, setNetError] = useState<LookupError | undefined>();
  const [manualNote, setManualNote] = useState('');
  const [pick, setPick] = useState<FoundBook | null>(null);
  const [pages, setPages] = useState(200);
  const [man, setMan] = useState({ t: '', a: '', p: '' });

  const local = useMemo(() => (q.trim() ? CATALOG.filter((b) => matchesQuery(q, b.title, b.author)) : CATALOG.slice(0, 6)), [q]);

  // Online search, debounced.
  useEffect(() => {
    if (q.trim().length < 2) { setRemote([]); setNetError(undefined); return; }
    setLoading(true);
    const id = setTimeout(async () => {
      const found = await searchBooks(q.trim());
      setRemote(found.books.filter((f) => f.pages > 0 && !local.some((l) => l.title === f.title)));
      setNetError(found.error);
      setLoading(false);
    }, 450);
    return () => clearTimeout(id);
  }, [q, local]);

  const choose = (b: FoundBook) => { setPick(b); setPages(b.pages || 200); setStep('confirm'); };
  const confirm = () => {
    if (!pick) return;
    addBook({ id: pick.id, title: pick.title, author: pick.author, pages: pick.pages || pages, isbn: pick.isbn, cover: pick.cover, ink: pick.ink }, pages);
    if (router.canDismiss()) router.dismiss(); else router.replace('/library');
  };

  const toManual = (note = '') => { setManualNote(note); setStep('manual'); };

  if (step === 'scan') {
    return (
      <Scanner onClose={() => setStep('search')} onManual={() => toManual()}
        onFound={({ book, error }) => (book ? choose(book)
          : toManual(error === 'offline' ? 'ما فيه اتصال، فما قدرنا نجيب بيانات الكتاب. اكتبها هنا.' : 'ما لقينا هالباركود. اكتب بيانات الكتاب هنا.'))} />
    );
  }

  if (step === 'confirm' && pick) {
    const [cover, ink] = pick.cover && pick.ink ? [pick.cover, pick.ink] : coverFor(pick.title);
    return (
      <Screen edges={['top', 'bottom']} footer={<PrimaryButton label="أضف لمكتبتي" onPress={confirm} disabled={pages < 1} />}>
        <TopBar title="أضف كتاب" onBack={() => setStep('search')} />
        <View style={{ alignItems: 'center', gap: 12, paddingTop: 10 }}>
          <BookCover book={{ title: pick.title, author: pick.author, cover, ink }} width={118} height={174} showAuthor glow />
          <Txt size={22} weight={700} center>{pick.title}</Txt>
          {pick.author ? <Txt size={14} color={t.mu} center>{pick.author}</Txt> : null}
        </View>
        <View style={{ gap: 10 }}>
          <Txt size={15} weight={700}>كم صفحة في نسختك؟</Txt>
          <Stepper label="عدد الصفحات" value={pages} onChange={setPages} step={1} min={1} max={5000} />
          <Txt size={13} color={t.mu}>الطبعات تختلف، عدّلها حسب نسختك.</Txt>
        </View>
      </Screen>
    );
  }

  if (step === 'manual') {
    const p = parseIntInput(man.p) ?? 0;
    return (
      <Screen edges={['top', 'bottom']}
        footer={<PrimaryButton label="التالي" disabled={!man.t.trim() || p < 1}
          onPress={() => choose({ id: `u-${Date.now().toString(36)}`, title: man.t.trim(), author: man.a.trim(), pages: p })} />}>
        <TopBar title="إضافة يدوية" onBack={() => setStep('search')} />
        {manualNote ? <Txt size={14} color={t.tx2}>{manualNote}</Txt> : null}
        <Field label="اسم الكتاب" placeholder="مثلًا: رجال في الشمس" value={man.t} onChangeText={(v) => setMan({ ...man, t: v })} />
        <Field label="اسم الكاتب (اختياري)" value={man.a} onChangeText={(v) => setMan({ ...man, a: v })} />
        <Field label="عدد الصفحات" placeholder="مثلًا: 240" keyboardType="number-pad" value={man.p} onChangeText={(v) => setMan({ ...man, p: v })} />
      </Screen>
    );
  }

  const results: FoundBook[] = [...local, ...remote];
  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar title="أضف كتاب" close />
      <Field placeholder="ابحث باسم الكتاب أو الكاتب" value={q} onChangeText={setQ} autoFocus returnKeyType="search" accessibilityLabel="ابحث عن كتاب" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {Platform.OS !== 'web' ? <SecondaryButton label="امسح الباركود" onPress={() => setStep('scan')} style={{ flex: 1, height: 48 }} /> : null}
        <SecondaryButton label="إضافة يدوية" onPress={() => toManual()} style={{ flex: 1, height: 48 }} />
      </View>
      <Txt size={13} weight={700} color={t.mu}>{q.trim() ? 'النتائج' : 'كتب يقرأها الناس'}</Txt>
      {results.map((b) => {
        const has = shelf[b.id] && shelf[b.id].status !== 'done';
        const [cover, ink] = b.cover && b.ink ? [b.cover, b.ink] : coverFor(b.title);
        return (
          <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <BookCover book={{ title: b.title, author: b.author, cover, ink }} width={44} height={66} />
            <View style={{ flex: 1 }}>
              <Txt size={15} weight={700} numberOfLines={1}>{b.title}</Txt>
              <Txt size={13} color={t.mu} numberOfLines={1}>{b.author ? `${b.author} · ` : ''}{b.pages} صفحة</Txt>
            </View>
            <Pressable disabled={!!has} onPress={() => choose(b)} accessibilityLabel={has ? `${b.title} في مكتبتك` : `أضف ${b.title}`}
              style={{ height: 36, paddingHorizontal: 16, borderRadius: 999, justifyContent: 'center', backgroundColor: has ? t.tr : t.am }}>
              <Txt size={13} weight={800} color={has ? t.mu : t.onam} center lh={1.2}>{has ? 'عندك' : 'أضف'}</Txt>
            </Pressable>
          </View>
        );
      })}
      {loading ? <ActivityIndicator color={t.am} /> : null}
      {q.trim() && !loading && !results.length ? (
        <View style={{ gap: 6, alignItems: 'center', paddingVertical: 20 }}>
          <Txt size={17} weight={700} center>{netError === 'offline' ? 'ما فيه اتصال بالإنترنت' : netError ? 'البحث ما ضبط هالمرة' : `ما لقينا «${q}»`}</Txt>
          <Txt size={14} color={t.mu} center>{netError ? 'تقدر تضيف الكتاب يدوي، يكفي اسمه وعدد صفحاته.' : 'أضفه بنفسك، يكفي اسمه وعدد صفحاته.'}</Txt>
          <SecondaryButton label="إضافة يدوية" onPress={() => { setMan({ ...man, t: q }); toManual(); }} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : null}
    </Screen>
  );
}

function Scanner({ onClose, onFound, onManual }: {
  onClose: () => void; onManual: () => void;
  onFound: (r: { book: FoundBook | null; error?: LookupError }) => void;
}) {
  const [perm, request] = useCameraPermissions();
  const busy = useRef(false);
  const [status, setStatus] = useState('نلقى الكتاب لحاله أول ما يبان الرقم');
  const t = night;
  useEffect(() => { if (perm && !perm.granted && perm.canAskAgain) request(); }, [perm, request]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#05070F' }}>
      {perm?.granted ? (
        <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8'] }}
          onBarcodeScanned={async ({ data }) => {
            if (busy.current) return;
            busy.current = true;
            setStatus('لقينا الرقم، ندوّر الكتاب…');
            onFound(await findByIsbn(data));
          }} />
      ) : <View style={{ flex: 1 }} />}
      <View style={{ position: 'absolute', top: 60, left: 22, right: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="إلغاء المسح" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' }}>
          <IconClose color={t.tx} size={18} />
        </Pressable>
        <Txt size={16} weight={700} color={t.tx}>امسح الباركود</Txt>
        <IconCamera color={t.mu} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', top: '35%', left: 40, right: 40, height: 160, borderRadius: 16, borderWidth: 2, borderColor: t.am }} />
      <View style={{ position: 'absolute', bottom: 60, left: 22, right: 22, gap: 4 }}>
        <Txt size={16} weight={700} color={t.tx} center>وجّه الكاميرا على الباركود ورا الكتاب</Txt>
        <Txt size={13} color={t.mu} center>{perm && !perm.granted ? 'تدبّر يحتاج الكاميرا عشان يقرأ الباركود. تقدر تضيف الكتاب يدوي بدالها.' : status}</Txt>
        {perm && !perm.granted ? (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            {!perm.canAskAgain
              ? <SecondaryButton palette={t} label="افتح الإعدادات" onPress={() => Linking.openSettings()} style={{ flex: 1, height: 48 }} />
              : <SecondaryButton palette={t} label="اسمح بالكاميرا" onPress={() => request()} style={{ flex: 1, height: 48 }} />}
            <SecondaryButton palette={t} label="إضافة يدوية" onPress={onManual} style={{ flex: 1, height: 48 }} />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
