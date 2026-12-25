import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { SignIn } from '@/components/SignIn';
import { useStore } from '@/data/store';
import { online } from '@/data/supabase';

/** Right after the welcome. A reader who comes back gets their library and lands on Today, a new one goes on to pick books. */
export default function OnboardingAccount() {
  const { existing } = useLocalSearchParams<{ existing?: string }>();
  if (!online) return <Redirect href="/books" />;
  const next = () => { if (!useStore.getState().profile.onboarded) router.replace('/books'); };
  return <SignIn title={existing ? 'ادخل حسابك' : 'سجّل حسابك'} skip="أكمّل بدون حساب" onSkip={() => router.push('/books')} onDone={next} />;
}
