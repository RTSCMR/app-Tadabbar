import { TextInput, TextInputProps, View } from 'react-native';
import { fonts, radius, useTheme } from '@/theme';
import { H3, START } from './Txt';

interface Props extends TextInputProps { label?: string }

export function Field({ label, style, multiline, ...rest }: Props) {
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
          paddingHorizontal: 18, paddingVertical: multiline ? 14 : 0, color: t.tx, fontFamily: fonts.body[400], fontSize: 16,
          textAlign: START, writingDirection: 'rtl', textAlignVertical: multiline ? 'top' : 'center',
        }, style]}
      />
    </View>
  );
}
