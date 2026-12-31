import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BookPanel, BookRow, Field, H2, H3, IconButton, IconClose, Meta, PrimaryButton, RowButton, Screen, SecondaryButton, Stepper, TopBar, Txt, WhenPicker,
} from '@/components';
import { findByIsbn, FoundBook, LookupError } from '@/data/booksApi';
import { CATALOG, coverFor } from '@/data/catalog';
import { useStore } from '@/data/store';
import { matchesQuery, parseIntInput } from '@/domain/arabic';
import { dayKey } from '@/domain/dates';
import { planYearOf, When } from '@/domain/plan';
import { useBookSearch } from '@/hooks/useBookSearch';
import { night, radius, SESSION_BG, useTheme } from '@/theme';

type Step = 'search' | 'manual' | 'confirm' | 'scan';

export default function AddBook() {
  const t = useTheme();
  const addBook = useStore((s) => s.addBook);
  const shelf = useStore((s) => s.shelf);
  const [step, setStep] = useState<Step>('search');
  const [q, setQ] = useState('');
  const [manualNote, setManualNote] = useState('');
  const [pick, setPick] = useState<FoundBook | null>(null);
  const [pages, setPages] = useState(200);
  // Opened from the plan, a book goes to the plan unless the reader says otherwise.
  const { to } = useLocalSearchParams<{ to?: string }>();
  const [when, setWhen] = useState<When>(to === 'plan' ? 'plan' : 'now');
  const year = planYearOf(dayKey());
  const [man, setMan] = useState({ t: '', a: '', p: '' });

  const local = useMemo(() => (q.trim() ? CATALOG.filter((b) => matchesQuery(q, b.title, b.author)) : CATALOG.slice(0, 6)), [q]);

  const { books: found, loading, error: netError } = useBookSearch(q);
  const remote = found.filter((f) => !local.some((l) => l.title === f.title));

  const choose = (b: FoundBook) => { setPick(b); setPages(b.pages || 200); setStep('confirm'); };
  const confirm = () => {
    if (!pick) return;
    addBook({ id: pick.id, title: pick.title, author: pick.author, pages: pick.pages || pages, isbn: pick.isbn, cover: pick.cover, ink: pick.ink }, pages, when, year);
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
      <Screen edges={['top', 'bottom']} footer={<PrimaryButton label={when === 'plan' ? `أضف لخطة ${year}` : 'أضف لمكتبتي'} onPress={confirm} disabled={pages < 1} />}>
        <TopBar title="أضف كتاب" onBack={() => setStep('search')} />
        <BookPanel book={{ cover, ink }} style={{ paddingTop: 28, minHeight: 230, justifyContent: 'space-between', gap: 24 }}>
          <Txt head size={36} weight={800} lh={1.5} color={ink}>{pick.title}</Txt>
          {pick.author ? <Txt size={17} color={ink}>{pick.author}</Txt> : null}
        </BookPanel>
        <View style={{ gap: 8 }}>
          <H3 center>كم صفحة في نسختك؟</H3>
          <Stepper label="عدد الصفحات" value={pages} onChange={setPages} step={1} min={1} max={5000} />
          <Meta center>الطبعات تختلف، عدّلها حسب نسختك.</Meta>
        </View>
        <View style={{ gap: 8 }}>
          <H3 center>متى تقرأه؟</H3>
          <WhenPicker value={when} year={year} onChange={setWhen} />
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
        {manualNote ? <Meta size={15}>{manualNote}</Meta> : null}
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
        {Platform.OS !== 'web' ? <SecondaryButton label="امسح الباركود" onPress={() => setStep('scan')} style={{ flex: 1 }} /> : null}
        <SecondaryButton label="إضافة يدوية" onPress={() => toManual()} style={{ flex: 1 }} />
      </View>
      <H3 style={{ marginTop: 6 }}>{q.trim() ? 'النتائج' : 'كتب يقرأها الناس'}</H3>
      {results.map((b) => {
        const has = shelf[b.id] && shelf[b.id].status !== 'done';
        const [cover, ink] = b.cover && b.ink ? [b.cover, b.ink] : coverFor(b.title);
        return (
          <BookRow key={b.id} book={{ title: b.title, cover, ink }} meta={`${b.author ? `${b.author} · ` : ''}${b.pages} صفحة`}
            action={<RowButton label={has ? 'عندك' : 'أضف'} disabled={!!has} onPress={() => choose(b)} accessibilityLabel={has ? `${b.title} في مكتبتك` : `أضف ${b.title}`} />} />
        );
      })}
      {loading ? <ActivityIndicator color={t.mu} /> : null}
      {q.trim() && !loading && !results.length ? (
        <View style={{ gap: 12, paddingVertical: 20 }}>
          <H2>{netError === 'offline' ? 'ما فيه اتصال بالإنترنت' : netError ? 'البحث ما ضبط هالمرة' : `ما لقينا «${q}»`}</H2>
          <Meta size={15}>{netError ? 'تقدر تضيف الكتاب يدوي، يكفي اسمه وعدد صفحاته.' : 'أضفه بنفسك، يكفي اسمه وعدد صفحاته.'}</Meta>
          <SecondaryButton label="إضافة يدوية" onPress={() => { setMan({ ...man, t: q }); toManual(); }} />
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
  const open = useRef(true);
  const [status, setStatus] = useState('نلقى الكتاب لحاله أول ما يبان الرقم');
  const t = night;
  useEffect(() => { if (perm && !perm.granted && perm.canAskAgain) void request(); }, [perm, request]);
  useEffect(() => { open.current = true; return () => { open.current = false; }; }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: SESSION_BG }}>
      {perm?.granted ? (
        <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8'] }}
          onBarcodeScanned={async ({ data }) => {
            if (busy.current) return;
            busy.current = true;
            setStatus('لقينا الرقم، ندوّر الكتاب…');
            const found = await findByIsbn(data);
            // Closed while looking it up: the reader has moved on.
            if (open.current) onFound(found);
          }} />
      ) : <View style={{ flex: 1 }} />}
      <View style={{ position: 'absolute', top: 60, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconButton label="إلغاء المسح" onPress={onClose} fill="rgba(7,12,34,0.6)"><IconClose color={t.tx} size={20} /></IconButton>
        <H2 color={t.tx}>امسح الباركود</H2>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', top: '35%', alignSelf: 'center', width: 300, height: 200, borderRadius: radius.control, borderWidth: 3, borderColor: 'rgba(246,243,234,0.5)', justifyContent: 'center', paddingHorizontal: 20 }}>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: t.am }} />
      </View>
      <View style={{ position: 'absolute', bottom: 60, left: 20, right: 20, gap: 4 }}>
        <Txt size={16} weight={600} color={t.tx} center>وجّه الكاميرا على الباركود ورا الكتاب</Txt>
        <Txt size={15} color={t.mu} center>{perm && !perm.granted ? 'تدبّر يحتاج الكاميرا عشان يقرأ الباركود. تقدر تضيف الكتاب يدوي بدالها.' : status}</Txt>
        {perm && !perm.granted ? (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            {!perm.canAskAgain
              ? <SecondaryButton fill="rgba(246,243,234,0.14)" ink={t.tx} label="افتح الإعدادات" onPress={() => Linking.openSettings()} style={{ flex: 1 }} />
              : <SecondaryButton fill="rgba(246,243,234,0.14)" ink={t.tx} label="اسمح بالكاميرا" onPress={() => request()} style={{ flex: 1 }} />}
            <SecondaryButton fill="rgba(246,243,234,0.14)" ink={t.tx} label="إضافة يدوية" onPress={onManual} style={{ flex: 1 }} />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
