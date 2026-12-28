import { useLocalSearchParams } from 'expo-router';
import { Discussion, Meta, Screen, TopBar } from '@/components';
import { useCircle } from '@/data/circles';

/** An open discussion in a circle, at any page. `page` is set when it is on a note a reader shared. */
export default function DiscussionScreen() {
  const { id, circle: circleId, page } = useLocalSearchParams<{ id: string; circle: string; page?: string }>();
  const { circle, loaded, failed } = useCircle(circleId);
  if (!circle) {
    return (
      <Screen edges={['top', 'bottom']}>
        <TopBar from="نقاش" />
        <Meta size={15}>{failed ? 'ما قدرنا نجيب النقاش. تأكد من النت.' : loaded ? 'هالحلقة انتهت أو ما عادت موجودة.' : 'نجيب النقاش…'}</Meta>
      </Screen>
    );
  }
  return <Discussion kind="topic" id={id} circle={circle} note={!!page}
    head={<TopBar from={`${circle.title} · ${page ? `ملاحظة على صفحة ${page}` : 'نقاش'}`} />} />;
}
