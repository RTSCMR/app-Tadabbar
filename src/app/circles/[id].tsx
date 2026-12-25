import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BookCover, Card, Screen, TopBar, Txt } from '@/components';
import { fetchStations, useCircles } from '@/data/circles';
import { readersLabel, Station, whenLabel } from '@/domain/circles';
import { dayKey, shortDate } from '@/domain/dates';
import { useTheme } from '@/theme';

export default function CircleDetail() {
  const t = useTheme();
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
        <TopBar title="حلقة عامة" />
        <Txt size={14} color={t.mu} center>
          {circles ? 'هالحلقة انتهت أو ما عادت موجودة.' : failed ? 'ما قدرنا نجيب الحلقة. تأكد من النت.' : 'نجيب الحلقة…'}
        </Txt>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']} gap={22}>
      <TopBar title="حلقة عامة" />
      <View style={{ alignItems: 'center', gap: 14 }}>
        <BookCover book={circle} width={118} height={174} showAuthor />
        <View style={{ alignItems: 'center' }}>
          <Txt size={24} weight={700} center>{circle.title}</Txt>
          <Txt size={14} color={t.mu} center>{circle.author}</Txt>
        </View>
      </View>

      <Card style={{ gap: 4 }}>
        <Txt size={16} weight={700}>{readersLabel(circle.readers)}</Txt>
        <Txt size={14} color={t.tx2}>{whenLabel(circle.starts_on, dayKey())} · تنتهي {shortDate(circle.ends_on)}</Txt>
        {circle.typical_page ? <Txt size={14} color={t.tx2}>أغلب القرّاء حول صفحة {circle.typical_page}</Txt> : null}
      </Card>

      <View style={{ gap: 14 }}>
        <Txt size={20} weight={700} lh={1.35}>محطات النقاش</Txt>
        {stations === 'loading' ? <Txt size={14} color={t.mu}>نجيب المحطات…</Txt>
          : !stations ? <Txt size={14} color={t.mu}>ما قدرنا نجيب المحطات. تأكد من النت.</Txt>
            : !stations.length ? <Txt size={14} color={t.mu}>ما فيه محطات لهالحلقة.</Txt>
              : stations.map((s) => (
                <View key={s.id} style={{ flexDirection: 'row', gap: 14, alignItems: 'baseline' }}>
                  <Txt size={18} weight={700} style={{ minWidth: 44 }}>{s.page}</Txt>
                  <View style={{ flex: 1 }}>
                    <Txt size={15} weight={700}>{s.title}</Txt>
                    <Txt size={13} color={t.mu}>{s.question ?? `تنفتح لما توصل صفحة ${s.page}`}</Txt>
                  </View>
                </View>
              ))}
      </View>
    </Screen>
  );
}
