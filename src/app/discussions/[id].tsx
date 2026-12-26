import { useLocalSearchParams } from 'expo-router';
import { Discussion, Meta, Screen, TopBar } from '@/components';
import { useCircles } from '@/data/circles';

/** An open discussion in a circle, at any page. */
export default function DiscussionScreen() {
  const { id, circle: circleId } = useLocalSearchParams<{ id: string; circle: string }>();
  const { circles, failed } = useCircles();
  const circle = circles?.find((c) => c.id === circleId);
  if (!circle) {
    return (
      <Screen edges={['top', 'bottom']}>
        <TopBar from="نقاش" />
        <Meta size={15}>{circles ? 'هالحلقة انتهت أو ما عادت موجودة.' : failed ? 'ما قدرنا نجيب النقاش. تأكد من النت.' : 'نجيب النقاش…'}</Meta>
      </Screen>
    );
  }
  return <Discussion kind="topic" id={id} circle={circle} head={<TopBar from={`${circle.title} · نقاش`} />} />;
}
