import { ReactNode } from 'react';
import { Image, View, ViewStyle } from 'react-native';
import { radius, useTheme, useThemeName } from '@/theme';
import { H2, Txt } from './Txt';

export function Progress({ value, color, track }: { value: number; color?: string; track?: string }) {
  const t = useTheme();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: track ?? t.tr }}>
      <View style={{ width: `${Math.max(0, Math.min(100, value))}%`, height: '100%', borderRadius: 4, backgroundColor: color ?? t.tx }} />
    </View>
  );
}

/** A plain box. Used sparingly: most content sits straight on the page. */
export function Card({ children, style, tint }: { children: ReactNode; style?: ViewStyle; tint?: boolean }) {
  const t = useTheme();
  return (
    <View style={[{ backgroundColor: tint ? t.amS : t.s1, borderRadius: radius.control, padding: 18, gap: 12 }, style]}>
      {children}
    </View>
  );
}

/** Two things at the two ends of a line. */
export function Between({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, style]}>{children}</View>;
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return <Between><H2 style={{ flexShrink: 1 }}>{title}</H2>{action}</Between>;
}

export function Logo({ height = 44 }: { height?: number }) {
  const src = useThemeName() === 'night' ? require('@/assets/images/logo-light.png') : require('@/assets/images/logo-dark.png');
  return <Image source={src} accessibilityLabel="تدبّر" style={{ height, width: (height * 600) / 290 }} resizeMode="contain" />;
}

export function Avatar({ letter, size = 44, strong }: { letter: string; size?: number; strong?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: strong ? t.inv : t.s2 }}>
      <Txt head size={Math.round(size * 0.41)} weight={700} color={strong ? t.invt : t.tx} center lh={1.4}>{letter}</Txt>
    </View>
  );
}

/** How far along a multi-step flow is. */
export function Steps({ count, at }: { count: number; at: number }) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Progress value={((at + 1) / count) * 100} /></View>;
}
