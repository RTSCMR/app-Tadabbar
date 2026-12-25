import { TextInput, TextInputProps, View } from 'react-native';
import { fonts, radius, useTheme } from '@/theme';
import { H3, START } from './Txt';

interface Props extends TextInputProps { label?: string; error?: boolean }

export function Field({ label, error, style, multiline, ...rest }: Props) {
  const t = useTheme();
  return (
    <View style={{ gap: 8 }}>
      {label ? <H3>{label}</H3> : null}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={t.dim}
        multiline={multiline}
        {...rest}
        style={[{
          minHeight: multiline ? 100 : 56, borderRadius: radius.control, backgroundColor: t.s2,
          paddingHorizontal: 15.5, paddingVertical: multiline ? 11.5 : 0, color: t.tx, fontFamily: fonts.body[400], fontSize: 16,
          textAlign: START, writingDirection: 'rtl', textAlignVertical: multiline ? 'top' : 'center',
          borderWidth: 2.5, borderColor: error ? t.danger : 'transparent',
        }, style]}
      />
    </View>
  );
}
