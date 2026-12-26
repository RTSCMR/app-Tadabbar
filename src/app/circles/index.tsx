import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { CircleRow, Field, H3, Meta, Screen, SecondaryButton, TopBar } from '@/components';
import { loadCircles, useCircles } from '@/data/circles';
import { featuredFirst, useHome } from '@/data/home';
import { useStore } from '@/data/store';
import { matchesQuery } from '@/domain/arabic';
import { Circle, groupCircles } from '@/domain/circles';
import { dayKey } from '@/domain/dates';

export default function Circles() {
  const { circles, failed } = useCircles();
  const { featured } = useHome();
  const books = useStore((s) => s.books);
  const [q, setQ] = useState('');
  const groups = useMemo(
    () => groupCircles(featuredFirst((circles ?? []).filter((c) => !c.invite_code), featured).filter((c) => matchesQuery(q, c.title, c.author)), Object.values(books), dayKey()),
    [circles, q, books, featured],
  );
  const empty = !groups.mine.length && !groups.running.length && !groups.soon.length;

  const group = (title: string, items: Circle[]) => (items.length ? (
    <View style={{ gap: 14 }}>
      <H3>{title}</H3>
      {items.map((c) => <CircleRow key={c.id} circle={c} />)}
    </View>
  ) : null);

  return (
    <Screen edges={['top', 'bottom']} gap={22}>
      <TopBar title="الحلقات العامة" />
      <Field value={q} onChangeText={setQ} placeholder="ابحث باسم الكتاب أو الكاتب" accessibilityLabel="ابحث في الحلقات" returnKeyType="search" />
      {failed ? (
        <View style={{ gap: 12 }}>
          <Meta size={15}>{circles ? 'ما قدرنا نحدّث الحلقات. هذي آخر نسخة عندك.' : 'ما قدرنا نجيب الحلقات. تأكد من النت وجرّب مرة ثانية.'}</Meta>
          <SecondaryButton label="جرّب مرة ثانية" onPress={() => void loadCircles(true)} />
        </View>
      ) : null}
      {group('على كتبك', groups.mine)}
      {group('شغالة الحين', groups.running)}
      {group('تبدأ قريب', groups.soon)}
      {!circles && !failed ? <Meta size={15}>نجيب الحلقات…</Meta> : null}
      {circles && empty ? (
        <Meta size={15}>{q.trim() ? `ما فيه حلقة لـ«${q.trim()}» الحين` : 'ما فيه حلقات عامة الحين. ارجع لنا قريب.'}</Meta>
      ) : null}
    </Screen>
  );
}
