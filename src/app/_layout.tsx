import {
  Cairo_400Regular, Cairo_500Medium, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold, useFonts,
} from '@expo-google-fonts/cairo';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { I18nManager, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useStore } from '@/data/store';
import { circlesEnabled } from '@/data/supabase';
import { useTheme, useThemeName } from '@/theme';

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
    setDone(useStore.persist.hasHydrated());
    return unsub;
  }, []);
  return done;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Cairo_400Regular, Cairo_500Medium, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold });
  const hydrated = useHydrated();
  const ready = fontsLoaded && hydrated;
  const onboarded = useStore((s) => s.profile.onboarded);
  const t = useTheme();
  const name = useThemeName();

  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: '#0A1024' }} />;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
      <SafeAreaProvider>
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
          </Stack.Protected>
          <Stack.Protected guard={onboarded && circlesEnabled}>
            <Stack.Screen name="circles/index" />
            <Stack.Screen name="circles/[id]" />
          </Stack.Protected>
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
