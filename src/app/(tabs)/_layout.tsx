import type { BottomTabBarProps } from 'expo-router/tabs';
import { Tabs } from 'expo-router/tabs';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconChallenges, IconLibrary, IconMe, IconToday, PRESS_SCALE, Txt } from '@/components';
import { useTheme } from '@/theme';

const ITEMS = [
  { name: 'index', label: 'اليوم', Icon: IconToday },
  { name: 'challenges', label: 'التحديات', Icon: IconChallenges },
  { name: 'library', label: 'مكتبتي', Icon: IconLibrary },
  { name: 'me', label: 'أنا', Icon: IconMe },
];

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 14, right: 14, bottom: Math.max(insets.bottom, 12) + 4 }}>
      <View style={{
        height: 66, borderRadius: 24, backgroundColor: t.s1, borderWidth: 1, borderColor: t.ln2, padding: 7, gap: 4,
        flexDirection: 'row', boxShadow: `0 12px 28px -12px ${t.sh}, inset 0 1px 0 ${t.hl}`,
      }}>
        {state.routes.map((route, i) => {
          const item = ITEMS.find((x) => x.name === route.name);
          if (!item) return null;
          const on = state.index === i;
          const press = () => { if (!on) navigateToTab(route.key); };
          return (
            <Pressable key={route.key} onPress={press} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={item.label}
              style={({ pressed }) => ({ flex: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? t.amS : 'transparent', transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
              <item.Icon color={on ? t.am : t.dim} />
              <Txt size={13} weight={on ? 700 : 500} color={on ? t.tx : t.dim} center lh={1.3}>{item.label}</Txt>
            </Pressable>
          );
        })}
      </View>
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
