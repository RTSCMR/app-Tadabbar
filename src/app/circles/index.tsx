import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Card, CircleRow, Field, Screen, SecondaryButton, TopBar, Txt } from '@/components';
import { loadCircles, useCircles } from '@/data/circles';
import { useStore } from '@/data/store';
import { matchesQuery } from '@/domain/arabic';
import { Circle, groupCircles } from '@/domain/circles';
import { dayKey } from '@/domain/dates';
import { useTheme } from '@/theme';

export default function Circles() {
  const t = useTheme();
  const { circles, failed } = useCircles();
  const books = useStore((s) => s.books);
  const [q, setQ] = useState('');
  const groups = useMemo(
    () => groupCircles((circles ?? []).filter((c) => matchesQuery(q, c.title, c.author)), Object.values(books), dayKey()),
    [circles, q, books],
  );
  const empty = !groups.mine.length && !groups.running.length && !groups.soon.length;

  const group = (title: string, items: Circle[]) => (items.length ? (
    <View style={{ gap: 14 }}>
      <Txt size={13} weight={700} color={t.mu}>{title}</Txt>
      {items.map((c) => <CircleRow key={c.id} circle={c} />)}
    </View>
  ) : null);

  return (
    <Screen edges={['top', 'bottom']} gap={22}>
      <TopBar title="الحلقات العامة" />
      <Field value={q} onChangeText={setQ} placeholder="ابحث باسم الكتاب أو الكاتب" accessibilityLabel="ابحث في الحلقات" returnKeyType="search" />
      {failed ? (
        <Card style={{ gap: 10 }}>
          <Txt size={14} color={t.tx2}>{circles ? 'ما قدرنا نحدّث الحلقات. هذي آخر نسخة عندك.' : 'ما قدرنا نجيب الحلقات. تأكد من النت وجرّب مرة ثانية.'}</Txt>
          <SecondaryButton label="جرّب مرة ثانية" onPress={() => void loadCircles(true)} />
        </Card>
      ) : null}
      {group('على كتبك', groups.mine)}
      {group('شغالة الحين', groups.running)}
      {group('تبدأ قريب', groups.soon)}
      {!circles && !failed ? <Txt size={14} color={t.mu} center>نجيب الحلقات…</Txt> : null}
      {circles && empty ? (
        <Txt size={14} color={t.mu} center>{q.trim() ? `ما فيه حلقة لـ«${q.trim()}» الحين` : 'ما فيه حلقات عامة الحين. ارجع لنا قريب.'}</Txt>
      ) : null}
    </Screen>
  );
}
