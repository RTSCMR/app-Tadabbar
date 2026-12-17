import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { BookCover, Card, Field, IconCheck, PrimaryButton, Screen, Steps, TextButton, Txt } from '@/components';
import { FoundBook, LookupError, searchBooks } from '@/data/booksApi';
import { CATALOG, coverFor, STARTER_IDS } from '@/data/catalog';
import { useOnboarding } from '@/data/onboarding';
import type { Book } from '@/data/types';
import { matchesQuery } from '@/domain/arabic';
import { useTheme } from '@/theme';

const asBook = (f: FoundBook): Book => {
  const [cover, ink] = f.cover && f.ink ? [f.cover, f.ink] : coverFor(f.title);
  return { ...f, cover, ink };
};

export default function PickBooks() {
  const t = useTheme();
  const { books, extra, toggleBook } = useOnboarding();
  const [q, setQ] = useState('');
  const [remote, setRemote] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [netError, setNetError] = useState<LookupError | undefined>();

  const query = q.trim();
  const local = useMemo(
    () => (query ? CATALOG.filter((b) => matchesQuery(query, b.title, b.author)) : STARTER_IDS.map((id) => CATALOG.find((b) => b.id === id)!)),
    [query],
  );

  // Not in the built-in list? Look it up online (debounced).
  useEffect(() => {
    if (query.length < 2) { setRemote([]); setNetError(undefined); setLoading(false); return; }
    setLoading(true);
    const id = setTimeout(async () => {
      const found = await searchBooks(query);
      setRemote(found.books.filter((f) => f.pages > 0 && !local.some((l) => l.title === f.title)).slice(0, 9).map(asBook));
      setNetError(found.error);
      setLoading(false);
    }, 450);
    return () => clearTimeout(id);
  }, [query, local]);

  // Keep every picked book visible after the search text changes, even ones not in the current results.
  const shown = [...local, ...remote];
  const picked = books
    .map((id) => CATALOG.find((c) => c.id === id) ?? extra[id])
    .filter((b): b is Book => !!b && !shown.some((x) => x.id === b.id));
  const list = [...picked, ...shown];
  const count = books.length;

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={<PrimaryButton label={count ? `التالي · ${count === 1 ? 'كتاب' : count === 2 ? 'كتابين' : `${count} كتب`}` : 'اختر كتاب'} disabled={!count} onPress={() => router.push('/pace')} />}
    >
      <Steps count={2} at={0} />
      <View style={{ gap: 6 }}>
        <Txt size={30} weight={700} lh={1.35}>وش تقرأ هالأيام؟</Txt>
        <Txt size={15} color={t.mu}>اختر كتاب أو أكثر. تقدر تقرأ أكثر من كتاب بنفس الوقت.</Txt>
      </View>
      <Field placeholder="ابحث باسم الكتاب أو الكاتب" value={q} onChangeText={setQ} returnKeyType="search" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {list.map((b) => {
          const on = books.includes(b.id);
          return (
            <Pressable key={b.id} onPress={() => toggleBook(b.id, CATALOG.some((c) => c.id === b.id) ? undefined : b)}
              accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${b.title}، ${b.author}`}
              style={{ width: '30.5%', gap: 6 }}>
              <View style={{ borderRadius: 9, borderWidth: 2, borderColor: on ? t.am : 'transparent', padding: 2 }}>
                <BookCover book={b} width={96} style={{ width: '100%', height: undefined, aspectRatio: 2 / 3 }} />
                <View style={{
                  position: 'absolute', bottom: 8, left: 8, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: on ? t.am : 'rgba(0,0,0,0.25)', borderWidth: on ? 0 : 1.5, borderColor: 'rgba(255,255,255,0.6)',
                }}>
                  {on ? <IconCheck color="#0A1024" size={15} /> : null}
                </View>
              </View>
              <Txt size={13} color={t.mu} numberOfLines={1}>{b.author || ' '}</Txt>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ActivityIndicator color={t.mu} />
          <Txt size={14} color={t.mu}>ندوّر عليه…</Txt>
        </View>
      ) : null}

      <Card dashed style={{ gap: 6 }}>
        <Txt size={16} weight={700}>
          {netError === 'offline' ? 'ما فيه اتصال بالإنترنت'
            : netError === 'failed' ? 'البحث ما ضبط هالمرة'
              : query && !loading && !list.length ? `ما لقينا «${query}»` : 'كتابك مو هنا؟'}
        </Txt>
        <Txt size={14} color={t.mu}>
          {netError === 'offline'
            ? 'البحث يحتاج إنترنت. تقدر تكمّل الحين وتضيف كتابك بعدين من مكتبتك بمسح الباركود أو يدوي.'
            : netError === 'failed'
              ? 'جرّب بعد شوي. أو كمّل الحين وأضفه بعدين من مكتبتك بمسح الباركود أو يدوي.'
              : query
                ? 'تقدر تكمّل الحين وتضيفه بعدين من مكتبتك بمسح الباركود أو يدوي.'
              : 'اكتب اسمه فوق وندوّر عليه. أو كمّل الحين وأضفه بعدين من مكتبتك بمسح الباركود أو يدوي.'}
        </Txt>
        <TextButton onPress={() => router.push('/pace')} style={{ alignSelf: 'flex-start', marginTop: 2 }}>
          <Txt size={14} weight={700} color={t.amt}>{count ? 'كمّل، والباقي أضيفه بعدين' : 'كمّل، وأضيف كتابي بعدين'}</Txt>
        </TextButton>
      </Card>
    </Screen>
  );
}
