/** Design tokens taken from the Tadabbar design (night is the default). */
export const palettes = {
  night: {
    outer: '#05070F', bg: '#0A1024', s1: '#121A33', s2: '#18223F',
    tx: '#F3ECDD', tx2: '#C9C1AE', mu: '#9AA3BC', dim: '#8A93AD',
    ln: 'rgba(255,236,200,0.09)', hl: 'rgba(255,236,200,0.05)', ln2: 'rgba(243,236,221,0.16)', tr: 'rgba(243,236,221,0.08)',
    am: '#FFB23F', onam: '#0A1024', amt: '#FFC46B', amS: 'rgba(255,178,63,0.12)', glow: 'rgba(255,178,63,0.15)',
    blt: '#8CC8E6', blS: 'rgba(140,200,230,0.1)', inv: '#F3ECDD', invt: '#0A1024',
    sh: 'rgba(0,0,0,0.55)', pg: '#D9CBB0', rib: '#B5502C', danger: '#E5735A',
  },
  day: {
    outer: '#E9E6DF', bg: '#F7F5F0', s1: '#FFFFFF', s2: '#ECE8DF',
    tx: '#13234B', tx2: '#454E63', mu: '#5A6377', dim: '#5F6779',
    ln: 'rgba(19,35,75,0.08)', hl: 'transparent', ln2: 'rgba(19,35,75,0.18)', tr: 'rgba(19,35,75,0.08)',
    am: '#F5A524', onam: '#13234B', amt: '#8F5400', amS: '#FFF3D9', glow: 'rgba(255,178,63,0.16)',
    blt: '#1F6488', blS: '#E8F1F6', inv: '#13234B', invt: '#F7F5F0',
    sh: 'rgba(19,35,75,0.18)', pg: '#E2D4B8', rib: '#A8452B', danger: '#B3412A',
  },
} as const;

export type ThemeName = keyof typeof palettes;
export type Palette = { [K in keyof (typeof palettes)['night']]: string };

/** The reading session, scanner and year-in-review screens are always night. */
export const night: Palette = palettes.night;

export const fonts = {
  400: 'Cairo_400Regular',
  500: 'Cairo_500Medium',
  600: 'Cairo_600SemiBold',
  700: 'Cairo_700Bold',
  800: 'Cairo_800ExtraBold',
} as const;
export type Weight = keyof typeof fonts;

export const radius = { book: 6, button: 4, field: 12, small: 12, card: 20, pill: 999 } as const;

/** Motion curves from the design (ease-out for entrances, drawer for sheets). */
export const ease = { out: [0.23, 1, 0.32, 1], drawer: [0.32, 0.72, 0, 1] } as const;
export const space = { page: 22 } as const;
