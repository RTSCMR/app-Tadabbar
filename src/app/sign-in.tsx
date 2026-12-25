import { router, useLocalSearchParams } from 'expo-router';
import { SignIn } from '@/components/SignIn';
import { joinWithBook } from '@/data/account';
import { useCirclesStore } from '@/data/circles';

/** Opened from «أنا», or by a guest joining a circle, who then lands back on the circle already in it. */
export default function SignInScreen() {
  const { circle: id } = useLocalSearchParams<{ circle?: string }>();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/me'));
  const done = async () => {
    const circle = id && useCirclesStore.getState().circles?.find((c) => c.id === id);
    // If joining fails the circle page still has its button.
    if (circle) await joinWithBook(circle);
    back();
  };
  return <SignIn why={id ? 'join' : 'new'} onBack={back} onDone={done} />;
}
