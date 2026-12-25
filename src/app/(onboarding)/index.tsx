import { router } from 'expo-router';
import { View } from 'react-native';
import { H1, Logo, PrimaryButton, Screen, TextButton } from '@/components';
import { useAccount } from '@/data/account';
import { online } from '@/data/supabase';
import { useTheme } from '@/theme';

export default function Welcome() {
  const t = useTheme();
  const signedIn = useAccount((s) => !!s.user);
  const ask = online && !signedIn;
  return (
    <Screen scroll={false} edges={['top', 'bottom']} footer={
      <View style={{ gap: 6 }}>
        <PrimaryButton label="ابدأ" onPress={() => router.push(ask ? '/account' : '/books')} />
        {ask ? <TextButton color={t.tx} onPress={() => router.push({ pathname: '/account', params: { existing: '1' } })}>عندي حساب</TextButton> : null}
      </View>
    }>
      <View style={{ flex: 1, justifyContent: 'flex-end', gap: 110, paddingBottom: 24 }}>
        <View style={{ alignItems: 'center' }}><Logo height={140} /></View>
        <H1 size={36} lh={1.4}>{'كمّل كتابك،\nولو انقطعت.'}</H1>
      </View>
    </Screen>
  );
}
