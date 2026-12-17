import { ReactNode } from 'react';
import { Image, View, ViewStyle } from 'react-native';
import { radius, useTheme, useThemeName } from '@/theme';
import { Txt } from './Txt';

export function Progress({ value, height = 6, color }: { value: number; height?: number; color?: string }) {
  const t = useTheme();
  const c = color ?? t.am;
  return (
    <View style={{ flex: 1, height, borderRadius: height / 2, backgroundColor: t.tr }}>
      <View style={{
        width: `${Math.max(0, Math.min(100, value))}%`, height: '100%', borderRadius: height / 2, backgroundColor: c,
        boxShadow: value > 0 ? `0 0 6px ${c}38` : undefined,
      }} />
    </View>
  );
}

export function Card({ children, style, dashed, tint }: { children: ReactNode; style?: ViewStyle; dashed?: boolean; tint?: boolean }) {
  const t = useTheme();
  return (
    <View style={[{
      backgroundColor: tint ? t.amS : t.s1, borderWidth: tint ? 0 : dashed ? 1.5 : 1, borderStyle: dashed ? 'dashed' : 'solid',
      borderColor: dashed ? t.ln2 : t.ln, borderRadius: radius.card, paddingVertical: 16, paddingHorizontal: 18, gap: 12,
      boxShadow: tint || dashed ? undefined : `inset 0 1px 0 ${t.hl}`,
    }, style]}>
      {children}
    </View>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Txt size={20} weight={700} lh={1.35}>{title}</Txt>
      {action}
    </View>
  );
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: 1, backgroundColor: t.ln }} />;
}

export function Dot({ color, glow }: { color: string; glow?: boolean }) {
  return <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color, boxShadow: glow ? `0 0 8px ${color}99` : undefined }} />;
}

export function Logo({ height = 30, light }: { height?: number; light?: boolean }) {
  const name = useThemeName();
  const src = light || name === 'night' ? require('@/assets/images/logo-light.png') : require('@/assets/images/logo-dark.png');
  return <Image source={src} accessibilityLabel="تدبّر" style={{ height, width: (height * 600) / 290 }} resizeMode="contain" />;
}

export function Avatar({ letter, size = 40, color, ring }: { letter: string; size?: number; color?: string; ring?: boolean }) {
  const t = useTheme();
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
      backgroundColor: color ?? t.s2, borderWidth: ring ? 1.5 : 0, borderColor: t.am,
    }}>
      <Txt size={size * 0.38} weight={800} color={color ? '#fff' : t.amt} center lh={1.2}>{letter}</Txt>
    </View>
  );
}

/** Top progress dashes for multi-step flows. */
export function Steps({ count, at }: { count: number; at: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessibilityElementsHidden>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{
          flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= at ? t.am : t.tr,
        }} />
      ))}
    </View>
  );
}
