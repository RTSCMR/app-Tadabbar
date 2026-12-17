import { TextInput, TextInputProps, View } from 'react-native';
import { fonts, radius, useTheme } from '@/theme';
import { START, Txt } from './Txt';

interface Props extends TextInputProps { label?: string; hint?: string; multiline?: boolean }

export function Field({ label, hint, style, multiline, ...rest }: Props) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {label ? <Txt size={13} weight={700} color={t.mu}>{label}</Txt> : null}
      <TextInput
        placeholderTextColor={t.dim}
        multiline={multiline}
        {...rest}
        style={[{
          minHeight: multiline ? 96 : 48, borderRadius: radius.field, backgroundColor: t.s1, borderWidth: 1, borderColor: t.ln,
          paddingHorizontal: 16, paddingVertical: multiline ? 12 : 0, color: t.tx, fontFamily: fonts[500], fontSize: 15,
          textAlign: START, writingDirection: 'rtl', textAlignVertical: multiline ? 'top' : 'center',
        }, style]}
      />
      {hint ? <Txt size={13} color={t.mu}>{hint}</Txt> : null}
    </View>
  );
}
