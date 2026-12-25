import { I18nManager, Platform, StyleSheet, Text, TextProps, TextStyle } from 'react-native';
import { FontKind, fonts, useTheme, Weight } from '@/theme';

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
  /** Alexandria instead of the body font. */
  head?: boolean;
}

/**
 * Both fonts draw outside their own line: the tail of ي and the hamza of أ go past the
 * ascent and descent the files declare, and whatever leaves the text box can be cut (always on phones, on the web for one-line text).
 * `up` and `down` are how far the ink reaches from the baseline, vowel marks included,
 * as a share of the font size (measured from the font files).
 */
const METRICS: Record<FontKind, { ascent: number; descent: number; up: number; down: number }> = {
  head: { ascent: 0.968, descent: 0.251, up: 1.12, down: 0.59 },
  body: { ascent: 1.085, descent: 0.415, up: 1.13, down: 0.57 },
};

/** Room to add above and below so nothing is cut, in points. */
export function inkRoom(kind: FontKind, size: number, lh: number) {
  const m = METRICS[kind];
  const half = (lh - m.ascent - m.descent) / 2;
  // On a line shorter than the font, iOS cuts only the top and Android shares the cut.
  const above = half < 0 ? lh - m.descent : m.ascent + half;
  const below = m.descent + half;
  return { top: Math.ceil(Math.max(0, m.up - above) * size), bottom: Math.ceil(Math.max(0, m.down - below) * size) };
}

const num = (v: unknown) => (typeof v === 'number' ? v : 0);

/** All app text, right-to-left. Extra room around the ink is taken back by negative margins, so layout never moves. */
export function Txt({ size = 15, weight = 400, color, center, lh = 1.6, head, style, ...rest }: TxtProps) {
  const t = useTheme();
  const kind: FontKind = head ? 'head' : 'body';
  const base: TextStyle = {
    fontFamily: fonts[kind][weight],
    fontSize: size,
    lineHeight: Math.round(size * lh),
    color: color ?? t.tx,
    writingDirection: 'rtl',
    textAlign: center ? 'center' : START,
  };
  const s = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const room = inkRoom(kind, size, lh);
  return (
    <Text {...rest} style={[base, s, {
      paddingTop: num(s.paddingTop) + room.top, marginTop: num(s.marginTop) - room.top,
      paddingBottom: num(s.paddingBottom) + room.bottom, marginBottom: num(s.marginBottom) - room.bottom,
    }]} />
  );
}

/** The design's text styles. Every prop can still be overridden. */
export const H1 = (p: TxtProps) => <Txt accessibilityRole="header" head size={30} weight={700} lh={1.5} {...p} />;
export const H2 = (p: TxtProps) => <Txt accessibilityRole="header" head size={21} weight={700} lh={1.4} {...p} />;
export const H3 = (p: TxtProps) => <Txt head size={17} weight={600} lh={1.45} {...p} />;
/** Big numbers: streak, page, rank. */
export const Num = (p: TxtProps) => <Txt head size={36} weight={800} lh={1} {...p} />;
export function Meta(p: TxtProps) {
  const t = useTheme();
  return <Txt size={14} color={t.mu} {...p} />;
}
