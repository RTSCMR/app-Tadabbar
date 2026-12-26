import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { BookRow, H3, LinkButton, Meta, PrimaryButton, RowButton, Screen, Segmented, TopBar, Txt } from '@/components';
import { CreateError, createPrivateCircle, useAccount } from '@/data/account';
import { useStore } from '@/data/store';
import { online } from '@/data/supabase';
import { useTheme } from '@/theme';

const LENGTHS: [number, string][] = [[14, 'أسبوعين'], [30, 'شهر'], [60, 'شهرين'], [90, '3 شهور']];

const PROBLEM: Record<CreateError, string> = {
  tooMany: 'عندك 5 حلقات خاصة شغالة. اطلع من وحدة أو انتظر تخلص.',
  failed: 'ما ضبطت هالمرة. تأكد من النت وجرّب مرة ثانية.',
};

/** Pick a book and how long, and the circle opens with its invite link. */
export default function NewCircle() {
  const t = useTheme();
  const { book: asked } = useLocalSearchParams<{ book?: string }>();
  const user = useAccount((s) => s.user);
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const currentId = useStore((s) => s.currentBookId);
  const [picked, setPicked] = useState(asked);
  const [days, setDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<CreateError | null>(null);
  if (!online) return <Redirect href="/" />;

  const mine = Object.values(shelf).filter((e) => e.status !== 'done' && books[e.bookId]);
  // A book added from here becomes the current one, so it comes back already chosen.
  const chosen = mine.find((e) => e.bookId === picked) ?? mine.find((e) => e.bookId === currentId) ?? mine[0];

  const create = async () => {
    if (!chosen) return;
    if (!user) { router.push({ pathname: '/sign-in', params: { why: 'create' } }); return; }
    setBusy(true);
    setProblem(null);
    const made = await createPrivateCircle(books[chosen.bookId], chosen.pages, days);
    setBusy(false);
    if ('error' in made) setProblem(made.error);
    else router.replace({ pathname: '/circles/[id]', params: { id: made.id } });
  };

  return (
    <Screen edges={['top', 'bottom']} gap={22}
      footer={(
        <View style={{ gap: 6 }}>
          {problem ? <Txt size={15} weight={600} color={t.danger} center accessibilityRole="alert">{PROBLEM[problem]}</Txt> : null}
          <PrimaryButton label={busy ? 'لحظة…' : 'سوّ الحلقة'} disabled={busy || !chosen} onPress={() => void create()} />
        </View>
      )}>
      <TopBar title="حلقة خاصة" />
      <Meta size={15}>ما يدخلها إلا اللي توصله دعوتك. تشوفون صفحات بعض وترتيبكم، وتناقشون الكتاب في محطاته.</Meta>
      <View style={{ gap: 12 }}>
        <H3>كم تستمر؟</H3>
        <Segmented label="مدة الحلقة" options={LENGTHS} value={days} onChange={setDays} />
      </View>
      <View style={{ gap: 14 }}>
        <H3>على أي كتاب؟</H3>
        {mine.map((e) => {
          const b = books[e.bookId];
          const on = e === chosen;
          return (
            <BookRow key={e.bookId} book={b} meta={`${b.author ? `${b.author} · ` : ''}${e.pages} صفحة`}
              action={<RowButton label={on ? 'مختار' : 'اختر'} on={on} accessibilityLabel={`${on ? 'مختار' : 'اختر'} ${b.title}`} onPress={() => setPicked(e.bookId)} />} />
          );
        })}
        <LinkButton label={mine.length ? 'أضف كتاب ثاني' : 'أضف كتاب'} onPress={() => { setPicked(undefined); router.push('/add-book'); }} />
      </View>
    </Screen>
  );
}
