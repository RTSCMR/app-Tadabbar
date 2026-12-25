import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BookPanel, H2, H3, Meta, Num, Screen, TopBar, Txt } from '@/components';
import { fetchStations, useCircles } from '@/data/circles';
import { readersLabel, Station, whenLabel } from '@/domain/circles';
import { dayKey, shortDate } from '@/domain/dates';

export default function CircleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { circles, failed } = useCircles();
  const circle = circles?.find((c) => c.id === id);
  const [stations, setStations] = useState<Station[] | null | 'loading'>('loading');

  useEffect(() => {
    let open = true;
    fetchStations(id).then((s) => { if (open) setStations(s); });
    return () => { open = false; };
  }, [id]);

  if (!circle) {
    return (
      <Screen edges={['top', 'bottom']}>
        <TopBar from="حلقة عامة" />
        <Meta size={15}>
          {circles ? 'هالحلقة انتهت أو ما عادت موجودة.' : failed ? 'ما قدرنا نجيب الحلقة. تأكد من النت.' : 'نجيب الحلقة…'}
        </Meta>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']} gap={18}>
      <TopBar from="حلقة عامة" />
      <BookPanel book={circle}>
        <Txt accessibilityRole="header" head size={36} weight={800} lh={1.45} color={circle.ink}>{circle.title}</Txt>
        <Txt size={16} color={circle.ink}>{circle.author}</Txt>
        <Txt head size={17} weight={700} color={circle.ink} style={{ marginTop: 34 }}>{readersLabel(circle.readers)}</Txt>
        <Txt size={15} lh={1.7} color={circle.ink}>{whenLabel(circle.starts_on, dayKey())} · تنتهي {shortDate(circle.ends_on)}</Txt>
        {circle.typical_page ? <Txt size={15} lh={1.7} color={circle.ink}>أغلب القرّاء حول صفحة {circle.typical_page}</Txt> : null}
      </BookPanel>

      <H2 style={{ marginTop: 10 }}>محطات النقاش</H2>
      {stations === 'loading' ? <Meta size={15}>نجيب المحطات…</Meta>
        : !stations ? <Meta size={15}>ما قدرنا نجيب المحطات. تأكد من النت.</Meta>
          : !stations.length ? <Meta size={15}>ما فيه محطات لهالحلقة.</Meta>
            : stations.map((s) => (
              <View key={s.id} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
                <Num size={22} style={{ minWidth: 58 }}>{s.page}</Num>
                <View style={{ flex: 1 }}>
                  <H3 size={16}>{s.title}</H3>
                  <Meta>{s.question ?? `تنفتح لما توصل صفحة ${s.page}`}</Meta>
                </View>
              </View>
            ))}
    </Screen>
  );
}
