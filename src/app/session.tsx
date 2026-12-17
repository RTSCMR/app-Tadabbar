import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { I18nManager, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Backdrop, Glow, PrimaryButton, Progress, SecondaryButton, TextButton, Txt } from '@/components';
import { useStore } from '@/data/store';
import { night } from '@/theme';

/** Rows run right-to-left here (forced RTL on phones, dir=rtl on web); digits must read left-to-right. */
const RTL_LAYOUT = Platform.OS === 'web' || I18nManager.isRTL;
const TIMER = 96;

const fmt = (secs: number) => {
  const m = Math.floor(secs / 60), s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

/** The reading session is always night: dark, quiet, one big timer. */
export default function Session() {
  const active = useStore((s) => s.active);
  const currentId = useStore((s) => s.currentBookId);
  const start = useStore((s) => s.startSession);
  const togglePause = useStore((s) => s.togglePause);
  const cancel = useStore((s) => s.cancelSession);
  const goal = useStore((s) => s.profile.sessionMinutes);
  const bookId = active?.bookId ?? currentId;
  const book = useStore((s) => (bookId ? s.books[bookId] : undefined));
  const entry = useStore((s) => (bookId ? s.shelf[bookId] : undefined));
  const [now, setNow] = useState(Date.now());

  // Start (or resume) the session when the screen opens; it survives the app being closed.
  useEffect(() => { if (!active && currentId) start(currentId); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);

  if (!book || !entry) return null;
  const paused = !!active?.pausedAt;
  const elapsed = active ? Math.max(0, Math.floor(((active.pausedAt ?? now) - active.startedAt - active.pausedMs) / 1000)) : 0;
  const target = goal * 60;
  const t = night;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#070B1A', paddingHorizontal: 28, paddingBottom: 24 }}>
      <Backdrop forceNight />
      <Glow size={600} top={170} opacity={0.2} />
      <View style={{ alignItems: 'center', gap: 2, paddingTop: 20 }}>
        <Txt size={14} color={t.mu} center>جلسة قراءة</Txt>
        <Txt size={22} weight={700} color={t.tx} center>{book.title}</Txt>
        <Txt size={13} color={t.dim} center>بدأت من صفحة {entry.page}</Txt>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 }}>
        <View accessible accessibilityLabel={`مرّت ${Math.floor(elapsed / 60)} دقيقة`} style={{ flexDirection: RTL_LAYOUT ? 'row-reverse' : 'row' }}>
          {fmt(elapsed).split('').map((ch, i) => (
            <Txt key={i} size={TIMER} weight={700} color={t.tx} center lh={1.15}
              style={{ width: ch === ':' ? TIMER * 0.3 : TIMER * 0.6, textShadowColor: 'rgba(255,178,63,0.14)', textShadowRadius: 28 }}>
              {ch}
            </Txt>
          ))}
        </View>
        <View style={{ width: 200, flexDirection: 'row' }}>
          <Progress value={(elapsed / target) * 100} color={t.am} height={4} />
        </View>
        <Txt size={14} color={t.mu} center>
          {paused ? 'الجلسة متوقفة' : elapsed >= target ? 'وصلت هدف الجلسة' : `باقي ${Math.max(1, Math.ceil((target - elapsed) / 60))} دقيقة على هدف الجلسة`}
        </Txt>
      </View>
      <Txt size={18} color={t.tx2} center style={{ marginBottom: 28 }}>الجوال بعيد، والكتاب قريب.</Txt>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <SecondaryButton palette={t} label={paused ? 'كمّل' : 'وقفة'} onPress={togglePause} style={{ flex: 1 }} />
        <PrimaryButton palette={{ ...t, bg: '#070B1A' }} label="أنهيت الجلسة" style={{ flex: 1.4 }}
          onPress={() => router.replace({ pathname: '/log', params: { minutes: String(Math.max(1, Math.round(elapsed / 60))) } })} />
      </View>
      <TextButton onPress={() => { cancel(); if (router.canGoBack()) router.back(); else router.replace('/'); }} style={{ alignSelf: 'center', marginTop: 6 }}>
        <Txt size={13} color={t.dim}>إلغاء الجلسة</Txt>
      </TextButton>
    </SafeAreaView>
  );
}
