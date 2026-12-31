import { Alexandria_600SemiBold } from '@expo-google-fonts/alexandria/600SemiBold';
import { Alexandria_700Bold } from '@expo-google-fonts/alexandria/700Bold';
import { Alexandria_800ExtraBold } from '@expo-google-fonts/alexandria/800ExtraBold';
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import { IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold';
import { IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { I18nManager, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { startAccount } from '@/data/account';
import { useStore } from '@/data/store';
import { online } from '@/data/supabase';
import { night, useTheme, useThemeName } from '@/theme';

/** react-native-web resolves start/end from this prop, not from the document. React Native has no such prop. */
const webDir = Platform.OS === 'web' ? ({ dir: 'rtl' } as object) : null;

SplashScreen.preventAutoHideAsync().catch(() => {});

// Arabic-first: the whole app lays out right to left.
I18nManager.allowRTL(true);
if (!I18nManager.isRTL && Platform.OS !== 'web') I18nManager.forceRTL(true);
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.dir = 'rtl';
  document.documentElement.lang = 'ar';
}

function useHydrated() {
  const [done, setDone] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setDone(true));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it may have finished before we subscribed
    setDone(useStore.persist.hasHydrated());
    return unsub;
  }, []);
  return done;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Alexandria_600SemiBold, Alexandria_700Bold, Alexandria_800ExtraBold,
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold,
  });
  const hydrated = useHydrated();
  const ready = fontsLoaded && hydrated;
  const onboarded = useStore((s) => s.profile.onboarded);
  const t = useTheme();
  const name = useThemeName();

  // After the phone's own reading has loaded, so a sync never runs against an empty phone.
  useEffect(() => { if (hydrated) startAccount(); }, [hydrated]);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: night.bg }} />;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
      <SafeAreaProvider>
        <View {...webDir} style={{ flex: 1 }}>
          <StatusBar style={name === 'night' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, animation: 'slide_from_left' }}>
            <Stack.Protected guard={!onboarded}>
              <Stack.Screen name="(onboarding)" />
            </Stack.Protected>
            <Stack.Protected guard={onboarded}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="session" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
              <Stack.Screen name="log" />
              <Stack.Screen name="reward" options={{ animation: 'fade' }} />
              <Stack.Screen name="book/[id]" />
              <Stack.Screen name="add-book" options={{ presentation: 'modal' }} />
              <Stack.Screen name="finish/[id]" />
              <Stack.Screen name="plan" />
            </Stack.Protected>
            <Stack.Protected guard={onboarded && online}>
              <Stack.Screen name="circles/index" />
              <Stack.Screen name="circles/new" />
              <Stack.Screen name="circles/[id]" />
              <Stack.Screen name="stations/[id]" />
              <Stack.Screen name="discussions/new" />
              <Stack.Screen name="discussions/[id]" />
              <Stack.Screen name="sign-in" />
            </Stack.Protected>
            {/* Not behind the welcome: a friend's link may be the first thing a new reader opens. */}
            <Stack.Protected guard={online}>
              <Stack.Screen name="join" />
            </Stack.Protected>
          </Stack>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
