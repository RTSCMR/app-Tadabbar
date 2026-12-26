import { router } from 'expo-router';
import { View } from 'react-native';
import { Between, BookPanel, Num, PrimaryButton, Rise, Screen, SessionNotes, TextButton, Txt } from '@/components';
import { useCirclesStore } from '@/data/circles';
import { useStore } from '@/data/store';
import { ltr } from '@/domain/arabic';
import { isCircleFor } from '@/domain/circles';
import { dayKey } from '@/domain/dates';
import { computeStreak } from '@/domain/streak';
import { useTheme } from '@/theme';

export default function Reward() {
  const t = useTheme();
  const r = useStore((s) => s.lastResult);
  const sessions = useStore((s) => s.sessions);
  const book = useStore((s) => (r ? s.books[r.bookId] : undefined));
  const entry = useStore((s) => (r ? s.shelf[r.bookId] : undefined));
  const circle = useCirclesStore((s) => s.circles?.find((c) => c.joined && book && isCircleFor(c, book)));
  if (!r || !book || !entry) return null;

  const streak = computeStreak(sessions.map((x) => x.day), dayKey());
  const repairing = !!streak.repair;
  const boostPts = r.boosted ? Math.round(r.counted * 0.5) : 0;

  return (
    <Screen edges={['top', 'bottom']} gap={22}
      footer={
        <View style={{ gap: 6 }}>
          <PrimaryButton label="رجوع لليوم" onPress={() => router.dismissTo('/')} />
          {circle
            ? <TextButton color={t.tx} onPress={() => router.replace({ pathname: '/circles/[id]', params: { id: circle.id } })}>شف ترتيبك في الحلقة</TextButton>
            : <TextButton color={t.tx} onPress={() => router.replace('/library')}>مكتبتي</TextButton>}
        </View>
      }>
      <Rise>
        <BookPanel book={book} style={{ paddingTop: 32, paddingBottom: 26, gap: 8 }}>
          <Txt size={16} weight={700} color={book.ink}>جلسة محفوظة</Txt>
          <Txt head size={44} weight={800} lh={1.4} color={book.ink}>{ltr(`+${r.gain}`)} صفحة</Txt>
          <Txt size={16} color={book.ink}>باقي {entry.pages - entry.page} صفحة على نهاية {book.title}</Txt>
        </BookPanel>
      </Rise>

      <Rise delay={70} style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
        <Num size={34}>{repairing ? ltr(`${streak.repair!.progress}/3`) : streak.current}</Num>
        <Txt size={15} lh={1.75} style={{ flex: 1 }}>
          {repairing
            ? `يوم ${streak.repair!.progress} من 3 لاسترجاع سلسلة الـ${streak.repair!.target}`
            : streak.restored ? `رجعت لك سلسلتك! صارت ${streak.current} يوم.`
            : `سلسلتك صارت ${streak.current} يوم. نشوفك بكرة.`}
        </Txt>
      </Rise>

      {r.boosted || r.overCap ? (
        <Rise delay={120} style={{ gap: 12 }}>
          <Row label="صفحات" value={`+${r.counted}`} />
          {r.boosted ? <Row label={`دفعة العائد ${ltr('×1.5')}`} value={`+${boostPts}`} /> : null}
          {r.overCap ? <Row label="فوق الحد المعقول · ما انحسبت" value={`−${r.gain - r.counted}`} muted /> : null}
        </Rise>
      ) : null}

      {r.faidaIds.length ? <Rise delay={120} style={{ gap: 12 }}><SessionNotes ids={r.faidaIds} book={book} /></Rise> : null}
    </Screen>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  const t = useTheme();
  const color = muted ? t.mu : t.tx;
  return <Between><Txt size={15} color={color}>{label}</Txt><Txt size={15} weight={700} color={color}>{ltr(value)}</Txt></Between>;
}
