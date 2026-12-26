import { router, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Composer, Meta, Screen, TopBar } from '@/components';
import { useCircles } from '@/data/circles';
import { postTopic } from '@/data/discussion';

/** Starts an open discussion in a circle, then opens it. */
export default function NewDiscussion() {
  const { circle: circleId } = useLocalSearchParams<{ circle: string }>();
  const { circles, failed } = useCircles();
  const circle = circles?.find((c) => c.id === circleId);

  const send = async (text: string, spoils: boolean) => {
    const r = await postTopic(circleId, text, spoils);
    if ('error' in r) return r.error;
    router.replace({ pathname: '/discussions/[id]', params: { id: r.data, circle: circleId } });
    return null;
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['top', 'bottom']}>
        <TopBar title="نقاش جديد" />
        {circle ? (
          <Composer circle={circle} label="وش ودّك تتكلم عنه؟" placeholder="سؤال، فكرة، أو شي وقفت عنده…" button="افتح النقاش" canSpoil send={send}
            note="يشوفه كل أعضاء الحلقة ويردون عليه. اختلف مع الرأي، مو مع صاحبه." />
        ) : <Meta size={15}>{circles ? 'هالحلقة انتهت أو ما عادت موجودة.' : failed ? 'ما قدرنا نجيب الحلقة. تأكد من النت.' : 'لحظة…'}</Meta>}
      </Screen>
    </KeyboardAvoidingView>
  );
}
