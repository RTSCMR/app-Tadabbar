import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BookPanel, Discussion, H1, H2, Meta, PrimaryButton, Progress, Screen, TopBar, Txt } from '@/components';
import { sync } from '@/data/account';
import { fetchStations, useCircles } from '@/data/circles';
import { useStore } from '@/data/store';
import { Circle, isCircleFor, pagesLabel, Station } from '@/domain/circles';

/** The discussion at one station. It opens when the reader reaches its page, so nobody spoils the book for anyone. */
export default function StationScreen() {
  const { id, circle: circleId } = useLocalSearchParams<{ id: string; circle: string }>();
  const { circles, failed } = useCircles();
  const circle = circles?.find((c) => c.id === circleId);
  const [stations, setStations] = useState<Station[] | null | 'loading'>('loading');
  useEffect(() => {
    let open = true;
    // Your latest page may still be on its way to the server, and it decides whether the station is open.
    void sync().then(() => fetchStations(circleId)).then((s) => { if (open) setStations(s); });
    return () => { open = false; };
  }, [circleId]);

  const list = Array.isArray(stations) ? stations : [];
  const index = list.findIndex((s) => s.id === id);
  const station = list[index];
  if (!circle || !station) {
    const waiting = stations === 'loading' || (!circles && !failed);
    return (
      <Screen edges={['top', 'bottom']}>
        <TopBar from="محطة نقاش" />
        <Meta size={15}>{waiting ? 'نجيب النقاش…' : stations && circles ? 'هالمحطة ما عادت موجودة.' : 'ما قدرنا نجيب النقاش. تأكد من النت.'}</Meta>
      </Screen>
    );
  }
  const head = (
    <>
      <TopBar from={`${circle.title} · محطة ${index + 1} من ${list.length}`} />
      <View>
        <Meta size={15}>صفحة {station.page}{station.reached ? ` · وصلها ${station.reached} من ${circle.readers}` : ''}</Meta>
        <H1 size={32}>{station.title}</H1>
      </View>
    </>
  );
  return station.unlocked
    ? (
      <Discussion kind="station" id={station.id} circle={circle} head={(
        <>
          {head}
          <BookPanel book={circle} style={{ gap: 8 }}>
            <Txt size={14} weight={700} color={circle.ink}>سؤال المحطة</Txt>
            <Txt head size={20} weight={600} lh={1.7} color={circle.ink}>{station.question}</Txt>
          </BookPanel>
        </>
      )} />
    )
    : <Screen edges={['top', 'bottom']} gap={18}>{head}<Locked circle={circle} station={station} /></Screen>;
}

function Locked({ circle, station }: { circle: Circle; station: Station }) {
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const { setCurrent, resumeBook } = useStore.getState();
  const mine = Object.values(shelf).find((e) => books[e.bookId] && isCircleFor(circle, books[e.bookId]));
  // Stations are in the circle's edition; the reader's own copy may have more or fewer pages.
  const page = mine ? Math.min(circle.pages, Math.round((mine.page * circle.pages) / mine.pages)) : 0;
  const left = Math.max(1, station.page - page);
  const read = () => {
    if (!mine) return;
    if (mine.status === 'paused') resumeBook(mine.bookId); else setCurrent(mine.bookId);
    router.push('/session');
  };
  return (
    <View style={{ gap: 16 }}>
      <View>
        <H2>{circle.joined ? `باقي لك ${pagesLabel(left)} وتدخل النقاش` : 'النقاش لأعضاء الحلقة'}</H2>
        <Meta size={15}>النقاش يتكلم عن اللي قبل صفحة {station.page}، عشان كذا ما ينفتح لك قبل ما توصلها.</Meta>
      </View>
      {circle.joined ? <Progress value={(page / station.page) * 100} /> : null}
      {circle.joined && mine && mine.status !== 'done' ? <PrimaryButton label={mine.page ? `كمّل من صفحة ${mine.page}` : 'ابدأ القراءة'} onPress={read} /> : null}
    </View>
  );
}
