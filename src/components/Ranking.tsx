import { useState } from 'react';
import { View } from 'react-native';
import { Circle, chaseLabel, pointsLabel, readerName, shortRanking, Standing, Station } from '@/domain/circles';
import { radius, useTheme } from '@/theme';
import { Avatar } from './Bits';
import { TextButton } from './Buttons';
import { H3, Meta, Num, Txt } from './Txt';

const initial = (s: Standing) => readerName(s).slice(0, 1);
const TOP = 10;

export function RankingList({ list }: { list: Standing[] }) {
  const t = useTheme();
  const [all, setAll] = useState(false);
  const short = shortRanking(list, TOP);
  return (
    <View style={{ gap: 2 }}>
      {(all ? list : short).map((s) => (
        <View key={s.user_id} accessible accessibilityLabel={`المركز ${s.rank}، ${readerName(s)}، صفحة ${s.page}، ${pointsLabel(s.points)}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 10, marginHorizontal: -10, borderRadius: radius.control, backgroundColor: s.is_me ? t.amS : 'transparent' }}>
          <Num size={22} center style={{ minWidth: 28 }} color={s.is_me ? t.tx : t.tx2}>{s.rank}</Num>
          <Avatar letter={initial(s)} size={42} strong={s.is_me} />
          <View style={{ flex: 1 }}>
            <H3 size={16} numberOfLines={1}>{readerName(s)}</H3>
            <Meta>صفحة {s.page}</Meta>
          </View>
          <Num size={22}>{s.points}</Num>
        </View>
      ))}
      {list.length > short.length ? <TextButton onPress={() => setAll(!all)}>{all ? 'اعرض الأوائل بس' : `اعرض الكل · ${list.length}`}</TextButton> : null}
    </View>
  );
}

/** Where everyone is in the book, drawn in the book's ink: stations are rings, readers are dots, you are the big one. */
export function CircleTrack({ circle, list, stations }: { circle: Circle; list: Standing[]; stations: Station[] }) {
  const at = (page: number) => `${Math.min(100, (page / circle.pages) * 100)}%` as const;
  const me = list.find((s) => s.is_me);
  const others = shortRanking(list, 6).filter((s) => !s.is_me);
  return (
    <View accessible accessibilityLabel={`${me ? `أنت عند صفحة ${me.page} من ${circle.pages}. ` : ''}${chaseLabel(list)}`}>
      <View style={{ height: 88, marginHorizontal: 16 }}>
        <View style={{ position: 'absolute', top: 40, start: 0, end: 0, height: 8, borderRadius: 4, backgroundColor: 'rgba(0,0,0,0.18)' }} />
        <View style={{ position: 'absolute', top: 40, start: 0, height: 8, borderRadius: 4, width: at(me?.page ?? 0), backgroundColor: circle.ink }} />
        {stations.map((s) => (
          <View key={s.id} style={{ position: 'absolute', top: 36, start: at(s.page), marginStart: -8, width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: circle.ink, backgroundColor: circle.cover }} />
        ))}
        {others.map((s, i) => (
          <Dot key={s.user_id} letter={initial(s)} start={at(s.page)} top={i % 2 ? 60 : 0} size={28} fill={circle.cover} ink={circle.ink} />
        ))}
        {me ? <Dot letter={initial(me)} start={at(me.page)} top={26} size={36} fill={circle.ink} ink={circle.cover} /> : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt size={13} weight={600} color={circle.ink}>البداية</Txt>
        <Txt size={13} weight={600} color={circle.ink}>{circle.pages}</Txt>
      </View>
    </View>
  );
}

function Dot({ letter, start, top, size, fill, ink }: { letter: string; start: `${number}%`; top: number; size: number; fill: string; ink: string }) {
  return (
    <View style={{ position: 'absolute', start, top, marginStart: -size / 2, width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: ink, backgroundColor: fill, alignItems: 'center', justifyContent: 'center' }}>
      <Txt head size={size * 0.42} weight={700} color={ink} center lh={1.4}>{letter}</Txt>
    </View>
  );
}
