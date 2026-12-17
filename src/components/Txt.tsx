import { I18nManager, Platform, Text, TextProps, TextStyle } from 'react-native';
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

/** All app text: Cairo, right-to-left, sized for Arabic line height. */
export function Txt({ size = 15, weight = 400, color, center, lh = 1.6, style, ...rest }: TxtProps) {
  const t = useTheme();
  const base: TextStyle = {
    fontFamily: fonts[weight],
    fontSize: size,
    lineHeight: Math.round(size * lh),
    color: color ?? t.tx,
    writingDirection: 'rtl',
    textAlign: center ? 'center' : START,
  };
  return <Text {...rest} style={[base, style]} />;
}
