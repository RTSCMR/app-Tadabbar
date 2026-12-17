import { router } from 'expo-router';
import { View } from 'react-native';
import { Glow, Logo, PrimaryButton, Screen, TextButton, Txt } from '@/components';
import { useTheme } from '@/theme';

export default function Welcome() {
  const t = useTheme();
  return (
    <Screen scroll={false} edges={['top', 'bottom']}>
      <Glow size={520} top={60} opacity={0.15} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 26, paddingTop: 60 }}>
        <Logo height={106} />
        <Txt size={20} weight={600} color={t.tx2} center>كمّل كتابك، ولو انقطعت.</Txt>
      </View>
      <View style={{ gap: 10 }}>
        <PrimaryButton label="ابدأ" onPress={() => router.push('/books')} />
        <TextButton onPress={() => router.push('/books')} style={{ alignSelf: 'center' }}>
          <Txt size={15} weight={600}>عندي حساب</Txt>
        </TextButton>
      </View>
    </Screen>
  );
}
