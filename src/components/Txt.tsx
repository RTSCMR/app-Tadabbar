import { Text, TextProps, TextStyle } from 'react-native';
import { fonts, useTheme, Weight } from '@/theme';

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
    textAlign: center ? 'center' : 'right',
  };
  return <Text {...rest} style={[base, style]} />;
}
