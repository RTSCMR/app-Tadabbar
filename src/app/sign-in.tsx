import { router } from 'expo-router';
import { SignIn } from '@/components/SignIn';

export default function SignInScreen() {
  const back = () => (router.canGoBack() ? router.back() : router.replace('/me'));
  return <SignIn title="حسابك" skip="مو الحين" onSkip={back} onDone={back} />;
}
