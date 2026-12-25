import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, I18nManager, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { H1, Num, PrimaryButton, Progress, TextButton, Txt, useReducedMotion } from '@/components';
import { useStore } from '@/data/store';
import { ease, night, SESSION_BG } from '@/theme';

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
  const [now, setNow] = useState(() => Date.now());

  // Start (or resume) the session when the screen opens; it survives the app being closed.
  useEffect(() => { if (!active && currentId) start(currentId); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);

  if (!book || !entry) return null;
  const paused = !!active?.pausedAt;
  const elapsed = active ? Math.max(0, Math.floor(((active.pausedAt ?? now) - active.startedAt - active.pausedMs) / 1000)) : 0;
  const target = goal * 60;
  const t = night;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: SESSION_BG, paddingHorizontal: 20, paddingBottom: 16 }}>
      <Lamp />
      <View style={{ alignItems: 'center', gap: 4, paddingTop: 44 }}>
        <Txt size={15} color={t.tx2} center>جلسة قراءة</Txt>
        <H1 size={28} color={t.tx} center>{book.title}</H1>
        <Txt size={15} color={t.tx2} center>بدأت من صفحة {entry.page}</Txt>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 }}>
        <View accessible accessibilityLabel={`مرّت ${Math.floor(elapsed / 60)} دقيقة`} style={{ flexDirection: RTL_LAYOUT ? 'row-reverse' : 'row' }}>
          {fmt(elapsed).split('').map((ch, i) => (
            <Num key={i} size={TIMER} color={t.tx} center style={{ width: ch === ':' ? TIMER * 0.32 : TIMER * 0.7 }}>{ch}</Num>
          ))}
        </View>
        <View style={{ width: 220 }}>
          <Progress value={(elapsed / target) * 100} color={t.tx} track="rgba(246,243,234,0.18)" />
        </View>
        <Txt size={16} color={t.tx2} center>
          {paused ? 'الجلسة متوقفة' : elapsed >= target ? 'وصلت هدف الجلسة' : `باقي ${Math.max(1, Math.ceil((target - elapsed) / 60))} دقيقة على هدف الجلسة`}
        </Txt>
      </View>
      <Txt size={15} color={t.mu} center style={{ marginBottom: 22 }}>الجوال بعيد، والكتاب قريب.</Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <PrimaryButton label={paused ? 'كمّل' : 'وقفة'} fill="rgba(246,243,234,0.14)" ink={t.tx} onPress={togglePause} style={{ flex: 1 }} />
        <PrimaryButton label="أنهيت الجلسة" fill={t.am} ink={t.onam} style={{ flex: 1.3 }}
          onPress={() => router.replace({ pathname: '/log', params: { minutes: String(Math.max(1, Math.round(elapsed / 60))) } })} />
      </View>
      <TextButton size={14} color={t.mu} onPress={() => { cancel(); if (router.canGoBack()) router.back(); else router.replace('/'); }} style={{ marginTop: 6 }}>
        إلغاء الجلسة
      </TextButton>
    </SafeAreaView>
  );
}

/** The logo's dash, lit over the page like a reading lamp. It switches on when the session opens. */
function Lamp() {
  const reduced = useReducedMotion();
  const on = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(on, { toValue: 1, duration: 700, easing: Easing.bezier(...ease.out), useNativeDriver: true }).start();
  }, [on]);
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 560 }}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="lamp" cx="50%" cy="34%" rx="56%" ry="34%" fx="50%" fy="34%">
              <Stop offset="0" stopColor="#FFB62E" stopOpacity={0.17} />
              <Stop offset="1" stopColor="#FFB62E" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#lamp)" />
        </Svg>
      </View>
      <View style={{ alignSelf: 'center', marginTop: 16, width: '47%', height: 12, borderRadius: 6, backgroundColor: 'rgba(255,182,46,0.28)' }}>
        <Animated.View style={{
          height: 12, borderRadius: 6, backgroundColor: '#FFD27A', boxShadow: '0 0 0 2px #FFB62E, 0 0 22px 2px rgba(255,182,46,0.45)',
          opacity: on, transform: reduced ? [] : [{ scaleX: on.interpolate({ inputRange: [0, 1], outputRange: [0.05, 1] }) }],
        }} />
      </View>
    </>
  );
}
