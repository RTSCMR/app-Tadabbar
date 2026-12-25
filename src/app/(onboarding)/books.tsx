import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { BookCover, Field, H1, H3, IconCheck, LinkButton, Meta, PrimaryButton, Screen, Steps } from '@/components';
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
      <View>
        <H1>وش تقرأ هالأيام؟</H1>
        <Meta size={15}>اختر كتاب أو أكثر. تقدر تقرأ أكثر من كتاب بنفس الوقت.</Meta>
      </View>
      <Field placeholder="ابحث باسم الكتاب أو الكاتب" value={q} onChangeText={setQ} returnKeyType="search" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 16 }}>
        {list.map((b) => {
          const on = books.includes(b.id);
          return (
            <Pressable key={b.id} onPress={() => toggleBook(b.id, CATALOG.some((c) => c.id === b.id) ? undefined : b)}
              accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${b.title}، ${b.author}`}
              style={{ width: '30.5%', gap: 6 }}>
              <View style={{ borderTopStartRadius: 9, borderBottomStartRadius: 9, borderTopEndRadius: 16, borderBottomEndRadius: 16, borderWidth: 2.5, borderColor: on ? t.tx : 'transparent', padding: 3, margin: -5.5 }}>
                <BookCover book={b} style={{ aspectRatio: 3 / 4 }}>
                  <View style={{
                    position: 'absolute', bottom: 8, end: 8, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: on ? '#F6F3EA' : 'rgba(255,255,255,0.35)',
                  }}>
                    {on ? <IconCheck color="#0B1230" size={16} /> : null}
                  </View>
                </BookCover>
              </View>
              <Meta size={13} numberOfLines={1} style={{ marginTop: 4 }}>{b.author || ' '}</Meta>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ActivityIndicator color={t.mu} />
          <Meta>ندوّر عليه…</Meta>
        </View>
      ) : null}

      <View style={{ marginTop: 8 }}>
        <H3 size={16}>
          {netError === 'offline' ? 'ما فيه اتصال بالإنترنت'
            : netError === 'failed' ? 'البحث ما ضبط هالمرة'
              : query && !loading && !list.length ? `ما لقينا «${query}»` : 'كتابك مو هنا؟'}
        </H3>
        <Meta>
          {netError === 'offline'
            ? 'البحث يحتاج إنترنت. تقدر تكمّل الحين وتضيف كتابك بعدين من مكتبتك بمسح الباركود أو يدوي.'
            : netError === 'failed'
              ? 'جرّب بعد شوي. أو كمّل الحين وأضفه بعدين من مكتبتك بمسح الباركود أو يدوي.'
              : query
                ? 'تقدر تكمّل الحين وتضيفه بعدين من مكتبتك بمسح الباركود أو يدوي.'
              : 'اكتب اسمه فوق وندوّر عليه. أو كمّل الحين وأضفه بعدين من مكتبتك بمسح الباركود أو يدوي.'}
        </Meta>
        <LinkButton label={count ? 'كمّل، والباقي أضيفه بعدين' : 'كمّل، وأضيف كتابي بعدين'} onPress={() => router.push('/pace')} />
      </View>
    </Screen>
  );
}
