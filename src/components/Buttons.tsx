import * as Haptics from 'expo-haptics';
import { ReactNode } from 'react';
import { Platform, Pressable, View, ViewStyle } from 'react-native';
import { radius, useTheme } from '@/theme';
import { PRESS_SCALE } from './Motion';
import { Txt } from './Txt';

const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

interface BtnProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  /** Colours of a button that sits on a book or on the session screen. */
  fill?: string;
  ink?: string;
}

/** The one main action of a screen: amber, or the book's own ink when it sits on a book. */
export function PrimaryButton({ label, onPress, disabled, style, fill, ink }: BtnProps) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [{
        minHeight: 56, borderRadius: radius.control, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center',
        backgroundColor: disabled ? t.s2 : fill ?? t.am, transform: [{ scale: pressed ? PRESS_SCALE : 1 }],
      }, style]}
    >
      <Txt head size={17} weight={700} color={disabled ? t.mu : ink ?? t.onam} center lh={1.4}>{label}</Txt>
    </Pressable>
  );
}

/** The other action. `outline` is for a button inside a card, so it does not read as one more field. */
export function SecondaryButton({ label, onPress, disabled, style, fill, ink, icon, outline }: BtnProps & { icon?: ReactNode; outline?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [{
        minHeight: 52, borderRadius: radius.control, paddingHorizontal: 10, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
        backgroundColor: outline ? 'transparent' : fill ?? t.s2, borderWidth: outline ? 2 : 0, borderColor: t.ln2, opacity: disabled ? 0.6 : 1, transform: [{ scale: pressed ? PRESS_SCALE : 1 }],
      }, style]}
    >
      {icon}
      <Txt head size={15} weight={600} color={ink ?? t.tx} center lh={1.4} style={{ flexShrink: 1 }}>{label}</Txt>
    </Pressable>
  );
}

/** A small button at the end of a row: outlined, or filled once chosen. */
export function RowButton({ label, onPress, on, disabled, accessibilityLabel }: {
  label: string; onPress: () => void; on?: boolean; disabled?: boolean; accessibilityLabel?: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected: on }}
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => ({
        minWidth: 76, minHeight: 44, paddingHorizontal: 14, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center',
        borderWidth: 2, borderColor: disabled ? 'transparent' : on ? t.inv : t.ln2, backgroundColor: on ? t.inv : 'transparent',
        transform: [{ scale: pressed ? PRESS_SCALE : 1 }],
      })}
    >
      <Txt size={14} weight={700} color={disabled ? t.mu : on ? t.invt : t.tx} center lh={1.4}>{label}</Txt>
    </Pressable>
  );
}

/** A quiet text button, under a main action. */
export function TextButton({ children, onPress, color, size = 15, style }: { children: ReactNode; onPress: () => void; color?: string; size?: number; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" hitSlop={6} onPress={onPress} style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 }, style]}>
      {typeof children === 'string' ? <Txt size={size} weight={600} color={color ?? t.mu} center>{children}</Txt> : children}
    </Pressable>
  );
}

/** An underlined link. The line is a border: an Arabic underline would cut through the letter tails. */
export function LinkButton({ label, onPress, color, style }: { label: string; onPress: () => void; color?: string; style?: ViewStyle }) {
  const t = useTheme();
  const c = color ?? t.tx;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress}
      style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', alignItems: 'flex-start', opacity: pressed ? 0.6 : 1 }, style]}>
      <View style={{ borderBottomWidth: 1.5, borderColor: c }}>
        <Txt size={14} weight={700} color={c} lh={1.7}>{label}</Txt>
      </View>
    </Pressable>
  );
}
