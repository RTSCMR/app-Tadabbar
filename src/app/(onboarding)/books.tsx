import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BookCover, Field, PrimaryButton, Screen, Steps, Txt } from '@/components';
import { CATALOG, STARTER_IDS } from '@/data/catalog';
import { useOnboarding } from '@/data/onboarding';
import { matchesQuery } from '@/domain/arabic';
import { useTheme } from '@/theme';

export default function PickBooks() {
  const t = useTheme();
  const { books, toggleBook } = useOnboarding();
  const [q, setQ] = useState('');
  const list = useMemo(
    () => (q ? CATALOG.filter((b) => matchesQuery(q, b.title, b.author)) : STARTER_IDS.map((id) => CATALOG.find((b) => b.id === id)!)),
    [q],
  );

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={<PrimaryButton label={books.length ? `التالي · ${books.length === 1 ? 'كتاب' : books.length === 2 ? 'كتابين' : `${books.length} كتب`}` : 'التالي'} disabled={!books.length} onPress={() => router.push('/friends')} />}
    >
      <Steps count={3} at={0} />
      <View style={{ gap: 6 }}>
        <Txt size={30} weight={700} lh={1.25}>وش تقرأ هالأيام؟</Txt>
        <Txt size={15} color={t.mu}>اختر كتاب أو أكثر. تقدر تقرأ أكثر من كتاب بنفس الوقت.</Txt>
      </View>
      <Field placeholder="ابحث باسم الكتاب أو الكاتب" value={q} onChangeText={setQ} returnKeyType="search" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {list.map((b) => {
          const on = books.includes(b.id);
          return (
            <Pressable key={b.id} onPress={() => toggleBook(b.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={b.title}
              style={{ width: '30.5%', gap: 6 }}>
              <View style={{ borderRadius: 9, borderWidth: 2, borderColor: on ? t.am : 'transparent', padding: 2 }}>
                <BookCover book={b} width={96} style={{ width: '100%', height: undefined, aspectRatio: 2 / 3 }} />
                <View style={{
                  position: 'absolute', bottom: 8, left: 8, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: on ? t.am : 'rgba(0,0,0,0.25)', borderWidth: on ? 0 : 1.5, borderColor: 'rgba(255,255,255,0.6)',
                }}>
                  {on ? <Txt size={13} weight={800} color="#0A1024" center lh={1.2}>✓</Txt> : null}
                </View>
              </View>
              <Txt size={12} color={t.mu} numberOfLines={1}>{b.author}</Txt>
            </Pressable>
          );
        })}
      </View>
      {q && !list.length ? <Txt size={14} color={t.mu}>ما لقينا «{q}». تقدر تضيفه بعدين من مكتبتك.</Txt> : null}
    </Screen>
  );
}
