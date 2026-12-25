import { router } from 'expo-router';
import { View } from 'react-native';
import { H1, Logo, PrimaryButton, Screen } from '@/components';

export default function Welcome() {
  return (
    <Screen scroll={false} edges={['top', 'bottom']} footer={<PrimaryButton label="ابدأ" onPress={() => router.push('/books')} />}>
      <View style={{ flex: 1, justifyContent: 'flex-end', gap: 110, paddingBottom: 24 }}>
        <View style={{ alignItems: 'center' }}><Logo height={140} /></View>
        <H1 size={36} lh={1.4}>{'كمّل كتابك،\nولو انقطعت.'}</H1>
      </View>
    </Screen>
  );
}
