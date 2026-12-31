import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { BookRow, H2, Meta, PrimaryButton, RowButton, Screen, SecondaryButton, Segmented, Stepper, TopBar, Txt, YearShelf } from '@/components';
import { useStore } from '@/data/store';
import { dayKey } from '@/domain/dates';
import { booksLabel, inPlan, planYearOf, READER_KINDS, rhythm, yearBooks } from '@/domain/plan';

/** The plan of a year: how many books, and which ones. */
export default function Plan() {
  const year = planYearOf(dayKey());
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const saved = useStore((s) => s.profile.yearGoal);
  const { setWhen, setProfile } = useStore.getState();
  const [goal, setGoal] = useState(saved);
  // A book keeps its place in the list while its button is pressed on and off.
  const open = Object.values(shelf).filter((e) => e.status !== 'done' && books[e.bookId]);
  const reading = open.filter((e) => e.status === 'reading');
  const waiting = open.filter((e) => e.status !== 'reading');
  const { done, ahead } = yearBooks(open.concat(Object.values(shelf).filter((e) => e.status === 'done' && books[e.bookId])), year);
  const left = goal - done.length - ahead.length;

  const save = () => {
    setProfile({ yearGoal: goal, goalYear: year });
    if (router.canGoBack()) router.back(); else router.replace('/');
  };

  return (
    <Screen edges={['top', 'bottom']} gap={22} footer={<PrimaryButton label="اعتمد خطتي" onPress={save} />}>
      <TopBar title={`خطة ${year}`} />
      <YearShelf year={year} goal={goal} />

      <View style={{ gap: 12 }}>
        <H2>أي قارئ بتكون؟</H2>
        <Segmented label="أي قارئ بتكون؟" options={READER_KINDS} value={goal} onChange={setGoal} />
        <Stepper kind="big" label="عدد الكتب" value={goal} onChange={setGoal} min={1} max={365} />
        <Txt size={16} weight={600} center>{rhythm(goal)}</Txt>
      </View>

      <View style={{ gap: 14 }}>
        <View>
          <H2>وش بتقرأ فيها؟</H2>
          <Txt size={15}>{left > 0 ? `باقي مكان ${booksLabel(left)}. مو لازم تختارها كلها الحين.` : 'رفّك مليان. وتقدر تغيّر كتبك متى ما بغيت.'}</Txt>
        </View>
        <SecondaryButton label="+ أضف كتاب لخطتك" onPress={() => router.push({ pathname: '/add-book', params: { to: 'plan' } })} />
        {reading.map((e) => <BookRow key={e.bookId} book={books[e.bookId]} meta="تقرأه الحين" action={<Meta>في الخطة</Meta>} />)}
        {waiting.map((e) => {
          const on = inPlan(e, year);
          const { title } = books[e.bookId];
          return (
            <BookRow key={e.bookId} book={books[e.bookId]} meta={e.page ? `وقفت عند صفحة ${e.page}` : `${e.pages} صفحة`}
              action={<RowButton on={on} label={on ? 'في الخطة ✓' : 'أضفه'} accessibilityLabel={on ? `شيل ${title} من الخطة` : `أضف ${title} للخطة`}
                onPress={() => setWhen(e.bookId, on ? 'later' : 'plan', year)} />} />
          );
        })}
      </View>
    </Screen>
  );
}
