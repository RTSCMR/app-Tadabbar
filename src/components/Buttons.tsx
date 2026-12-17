import * as Haptics from 'expo-haptics';
import { ReactNode } from 'react';
import { Platform, Pressable, View, ViewStyle } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { Palette, radius, useTheme } from '@/theme';
import { PRESS_SCALE } from './Motion';
import { Txt } from './Txt';

const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

interface BtnProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  palette?: Palette;
}

/**
 * The signature button: an amber book cover with page edges underneath
 * and a bookmark ribbon hanging off the end.
 */
export function PrimaryButton({ label, onPress, disabled, style, palette }: BtnProps) {
  const theme = useTheme();
  const t = palette ?? theme;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [{ height: 64, opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? PRESS_SCALE : 1 }] }, style]}
    >
      <View style={{ position: 'absolute', left: 2, right: 2, top: 8, height: 56, borderRadius: radius.button, backgroundColor: t.pg }} />
      <View style={{ position: 'absolute', left: 1, right: 1, top: 4, height: 55, borderRadius: radius.button, backgroundColor: t.bg }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 3, height: 54, borderRadius: radius.button, backgroundColor: t.pg }} />
      <View style={{ height: 56, borderRadius: radius.button, backgroundColor: t.am, alignItems: 'center', justifyContent: 'center' }}>
        <Txt size={16} weight={800} color={t.onam} center>{label}</Txt>
      </View>
      <Svg width={13} height={68} style={{ position: 'absolute', left: 22, top: -2 }} pointerEvents="none">
        <Polygon points="0,0 13,0 13,68 6.5,54 0,68" fill={t.rib} />
      </Svg>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress, disabled, style, palette }: BtnProps) {
  const theme = useTheme();
  const t = palette ?? theme;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [{
        height: 56, borderRadius: radius.button, borderWidth: 1.5, borderColor: t.ln2,
        alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.6 : 1,
        transform: [{ scale: pressed ? PRESS_SCALE : 1 }],
      }, style]}
    >
      <Txt size={15} weight={700} color={t.tx} center>{label}</Txt>
    </Pressable>
  );
}

export function TextButton({ children, onPress, color, size = 14, style }: { children: ReactNode; onPress: () => void; color?: string; size?: number; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" hitSlop={10} onPress={onPress} style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 }, style]}>
      {typeof children === 'string' ? <Txt size={size} weight={700} color={color ?? t.amt}>{children}</Txt> : children}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => ({
        minWidth: 48, height: 48, paddingHorizontal: 14, borderRadius: radius.small, alignItems: 'center', justifyContent: 'center',
        backgroundColor: selected ? t.am : t.s1, borderWidth: 1, borderColor: selected ? t.am : t.ln,
        transform: [{ scale: pressed ? PRESS_SCALE : 1 }],
      })}
    >
      <Txt size={15} weight={800} color={selected ? t.onam : t.tx} center>{label}</Txt>
    </Pressable>
  );
}
