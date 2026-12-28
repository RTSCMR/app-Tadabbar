import { router, useLocalSearchParams } from 'expo-router';
import { SignIn, SignInReason } from '@/components/SignIn';
import { joinWithBook } from '@/data/account';
import { fetchInvite, useCirclesStore } from '@/data/circles';

/** Opened from «أنا», by a guest starting a circle, or by one joining a circle, who then lands back on it already in. */
export default function SignInScreen() {
  const { circle: id, invite, why } = useLocalSearchParams<{ circle?: string; invite?: string; why?: SignInReason }>();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/me'));
  const done = async () => {
    const circle = invite ? await fetchInvite(invite) : id && useCirclesStore.getState().circles?.find((c) => c.id === id);
    // If joining fails the page behind still has its button.
    if (circle && typeof circle === 'object') await joinWithBook(circle);
    back();
  };
  return <SignIn why={id || invite ? 'join' : why ?? 'new'} onBack={back} onDone={done} />;
}
