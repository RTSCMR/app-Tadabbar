import { I18nManager, Platform, StyleSheet, Text, TextProps, TextStyle } from 'react-native';
import { fonts, useTheme, Weight } from '@/theme';

/**
 * On iOS and Android, once the app runs right-to-left, React Native swaps
 * textAlign 'left' and 'right'. The web does not. These give the physical
 * side we mean on every platform: START is the right edge, END the left.
 */
const flipped = Platform.OS !== 'web' && I18nManager.isRTL;
export const START = (flipped ? 'left' : 'right') as 'left' | 'right';
export const END = (flipped ? 'right' : 'left') as 'left' | 'right';

export interface TxtProps extends TextProps {
  size?: number;
  weight?: Weight;
  color?: string;
  center?: boolean;
  lh?: number;
}

/**
 * Cairo is tall: hamza and the tops of alef and lam reach about 1.57× the font size
 * above the bottom of the line. On iOS a line shorter than that cuts the tops off
 * (iOS sits the glyphs on the bottom of the line box). So on iOS every line gets at
 * least SAFE_LH, and a negative top margin takes the extra height back: the text
 * stays exactly where the tighter line put it, and nothing above it is clipped.
 */
const SAFE_LH = 1.6;
const lift = Platform.OS === 'ios';

const marginTopOf = (s: TextStyle) => {
  const m = s.marginTop ?? s.marginVertical ?? s.margin ?? 0;
  return typeof m === 'number' ? m : 0;
};

/** All app text: Cairo, right-to-left, sized for Arabic line height. */
export function Txt({ size = 15, weight = 400, color, center, lh = 1.6, style, ...rest }: TxtProps) {
  const t = useTheme();
  const tight = lift && lh < SAFE_LH;
  const base: TextStyle = {
    fontFamily: fonts[weight],
    fontSize: size,
    lineHeight: Math.round(size * (tight ? SAFE_LH : lh)),
    color: color ?? t.tx,
    writingDirection: 'rtl',
    textAlign: center ? 'center' : START,
  };
  if (!tight) return <Text {...rest} style={[base, style]} />;
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const back = Math.round(size * SAFE_LH) - Math.round(size * lh);
  return <Text {...rest} style={[base, flat, { marginTop: marginTopOf(flat) - back }]} />;
}
