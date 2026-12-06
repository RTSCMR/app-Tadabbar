import { Pressable, TextInput, View } from 'react-native';
import { digitsOnly } from '@/domain/arabic';
import { fonts, radius, useTheme } from '@/theme';
import { Txt } from './Txt';

interface Props {
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  max?: number;
  label: string;
  big?: boolean;
}

/** − [number] + : tap the number to type it (Arabic or Latin digits). */
export function Stepper({ value, onChange, step = 1, min = 0, max = 9999, label, big }: Props) {
  const t = useTheme();
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  const btn = (sign: 1 | -1) => (
    <Pressable accessibilityRole="button" accessibilityLabel={sign > 0 ? `${label} أكثر` : `${label} أقل`} onPress={() => onChange(clamp(value + sign * step))}
      style={({ pressed }) => ({ width: 52, height: 52, borderRadius: radius.field, backgroundColor: t.s2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Txt size={24} weight={700} center lh={1.2}>{sign > 0 ? '+' : '−'}</Txt>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {btn(-1)}
      <TextInput
        accessibilityLabel={label}
        value={String(value)}
        onChangeText={(v) => { const d = digitsOnly(v); onChange(d ? clamp(parseInt(d, 10)) : min); }}
        keyboardType="number-pad"
        selectTextOnFocus
        style={{
          flex: 1, minWidth: 0, width: 0, height: big ? 72 : 52, borderRadius: radius.field, backgroundColor: t.s1, borderWidth: 1, borderColor: t.ln,
          color: t.tx, fontFamily: fonts[800], fontSize: big ? 40 : 22, textAlign: 'center',
        }}
      />
      {btn(1)}
    </View>
  );
}

/** Segmented choice, used for note visibility. */
export function Segmented<K extends string>({ options, value, onChange }: { options: [K, string][]; value: K; onChange: (k: K) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 8, backgroundColor: t.s2 }}>
      {options.map(([k, l]) => {
        const on = k === value;
        return (
          <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="button" accessibilityState={{ selected: on }}
            style={{ flex: 1, borderRadius: 4, paddingVertical: 8, alignItems: 'center', backgroundColor: on ? t.am : 'transparent' }}>
            <Txt size={13} weight={700} color={on ? t.onam : t.tx} center lh={1.3}>{l}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
