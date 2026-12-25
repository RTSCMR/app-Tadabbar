import { Pressable, TextInput, View } from 'react-native';
import { digitsOnly } from '@/domain/arabic';
import { fonts, radius, useTheme } from '@/theme';
import { IconMinus, IconPlus } from './Icons';
import { IconButton } from './TopBar';
import { Txt } from './Txt';

interface Props {
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  max?: number;
  label: string;
  /** `big` is the one number a screen is about; `inline` sits inside a line of text. */
  kind?: 'big' | 'normal' | 'inline';
}

const SIZE = { big: 78, normal: 60, inline: 18 } as const;

/** − [number] + : tap the number to type it (Arabic or Latin digits). */
export function Stepper({ value, onChange, step = 1, min = 0, max = 9999, label, kind = 'normal' }: Props) {
  const t = useTheme();
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  const inline = kind === 'inline';
  const btn = (sign: 1 | -1) => (
    <IconButton label={sign > 0 ? `${label} أكثر` : `${label} أقل`} fill={inline ? 'transparent' : undefined} onPress={() => onChange(clamp(value + sign * step))}>
      {sign > 0 ? <IconPlus color={t.tx} /> : <IconMinus color={t.tx} />}
    </IconButton>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: inline ? 0 : 12, ...(inline ? { backgroundColor: t.s2, borderRadius: radius.control } : null) }}>
      {btn(-1)}
      <TextInput
        accessibilityLabel={label}
        value={String(value)}
        onChangeText={(v) => { const d = digitsOnly(v); onChange(d ? clamp(parseInt(d, 10)) : min); }}
        keyboardType="number-pad"
        selectTextOnFocus
        style={{
          ...(inline ? { width: 58 } : { flex: 1, minWidth: 0, width: 0 }), height: inline ? 46 : Math.round(SIZE[kind] * 1.35), padding: 0,
          color: t.tx, fontFamily: fonts.head[inline ? 700 : 800], fontSize: SIZE[kind], textAlign: 'center', includeFontPadding: false,
        }}
      />
      {btn(1)}
    </View>
  );
}

/** One choice out of a few, in a single strip. `big` is for short numbers. */
export function Segmented<K extends string | number>({ options, value, onChange, big, label }: {
  options: [K, string][]; value: K; onChange: (k: K) => void; big?: boolean; label?: string;
}) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: radius.control, backgroundColor: t.s2 }}>
      {options.map(([k, l]) => {
        const on = k === value;
        return (
          <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={l}
            style={{ flex: 1, minHeight: big ? 64 : 44, borderRadius: radius.inner, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.inv : 'transparent' }}>
            <Txt head={big} size={big ? 26 : 15} weight={700} color={on ? t.invt : t.tx} center lh={1.4}>{l}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
