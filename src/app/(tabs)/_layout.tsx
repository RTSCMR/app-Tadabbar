import type { BottomTabBarProps } from 'expo-router/tabs';
import { Tabs } from 'expo-router/tabs';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconChallenges, IconLibrary, IconMe, IconToday, PRESS_SCALE, Txt } from '@/components';
import { online } from '@/data/supabase';
import { useTheme } from '@/theme';

const ITEMS = [
  { name: 'index', label: 'اليوم', Icon: IconToday },
  // Circles need the server, so a build without it has no such tab.
  ...(online ? [{ name: 'challenges', label: 'التحديات', Icon: IconChallenges }] : []),
  { name: 'library', label: 'مكتبتي', Icon: IconLibrary },
  { name: 'me', label: 'أنا', Icon: IconMe },
];

/** The lit dash of the logo marks the open tab. */
function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{
      position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: t.s1, flexDirection: 'row',
      paddingHorizontal: 10, paddingBottom: Math.max(insets.bottom - 8, 10),
    }}>
      {state.routes.map((route, i) => {
        const item = ITEMS.find((x) => x.name === route.name);
        if (!item) return null;
        const on = state.index === i;
        const press = () => { if (!on) navigateToTab(route.key); };
        return (
          <Pressable key={route.key} onPress={press} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={item.label}
            style={({ pressed }) => ({ flex: 1, height: 74, paddingTop: 14, alignItems: 'center', justifyContent: 'center', gap: 3, transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
            <View style={{ position: 'absolute', top: 9, width: 26, height: 5, borderRadius: 3, backgroundColor: on ? t.am : 'transparent', boxShadow: on ? `0 0 12px 1px ${t.glow}` : undefined }} />
            <item.Icon color={on ? t.tx : t.dim} size={24} />
            <Txt size={13} weight={on ? 700 : 400} color={on ? t.tx : t.dim} center lh={1.4}>{item.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: t.bg } }}>
      {ITEMS.map((i) => <Tabs.Screen key={i.name} name={i.name} options={{ title: i.label }} />)}
    </Tabs>
  );
}
