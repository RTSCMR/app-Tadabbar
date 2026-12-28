/** Design tokens taken from the Tadabbar design (night is the default). */
export const palettes = {
  night: {
    bg: '#0B1230', s1: '#151E44', s2: '#222D5C',
    tx: '#F6F3EA', tx2: '#D3D8EC', mu: '#A7B0D0', dim: '#97A1C6',
    ln2: 'rgba(246,243,234,0.2)', tr: 'rgba(246,243,234,0.13)',
    am: '#FFB62E', onam: '#0B1230', amS: '#1D2A5C', glow: 'rgba(255,182,46,0.55)',
    inv: '#F6F3EA', invt: '#0B1230', danger: '#FF9C86',
  },
  day: {
    bg: '#F2F4FA', s1: '#FFFFFF', s2: '#E2E7F4',
    tx: '#0B1D4D', tx2: '#33416E', mu: '#56618A', dim: '#5B668E',
    ln2: 'rgba(11,29,77,0.22)', tr: 'rgba(11,29,77,0.12)',
    am: '#FFB21A', onam: '#0B1D4D', amS: '#E0E7F7', glow: 'rgba(255,178,26,0.5)',
    inv: '#0B1D4D', invt: '#F2F4FA', danger: '#A8300F',
  },
} as const;

export type ThemeName = keyof typeof palettes;
export type Palette = { [K in keyof (typeof palettes)['night']]: string };

/** The reading session and the scanner are always night, a shade darker than the app. */
export const night: Palette = palettes.night;
export const SESSION_BG = '#070C22';

/** Alexandria for headings, numbers and buttons. IBM Plex Sans Arabic for everything you read. */
export const fonts = {
  head: { 400: 'Alexandria_600SemiBold', 600: 'Alexandria_600SemiBold', 700: 'Alexandria_700Bold', 800: 'Alexandria_800ExtraBold' },
  body: { 400: 'IBMPlexSansArabic_400Regular', 600: 'IBMPlexSansArabic_600SemiBold', 700: 'IBMPlexSansArabic_700Bold', 800: 'IBMPlexSansArabic_700Bold' },
} as const;
export type FontKind = keyof typeof fonts;
export type Weight = keyof (typeof fonts)['body'];

/** Controls share one radius. Only books get the spine corners: round on the page side, tight on the spine. */
export const radius = { control: 14, inner: 10, sheet: 20 } as const;

/** Motion curves from the design (ease-out for entrances, drawer for sheets). */
export const ease = { out: [0.23, 1, 0.32, 1], drawer: [0.32, 0.72, 0, 1] } as const;
/** `section` is added to a page's own gap, so each part of a long page reads as its own. */
export const space = { page: 20, tabs: 122, section: 22 } as const;
