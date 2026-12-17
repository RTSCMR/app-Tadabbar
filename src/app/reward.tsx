import { router } from 'expo-router';
import { Share, View } from 'react-native';
import { Card, Glow, PrimaryButton, Rise, Screen, TextButton, Txt } from '@/components';
import { useStore } from '@/data/store';
import { dayKey } from '@/domain/dates';
import { computeStreak } from '@/domain/streak';
import { useTheme } from '@/theme';

export default function Reward() {
  const t = useTheme();
  const r = useStore((s) => s.lastResult);
  const sessions = useStore((s) => s.sessions);
  const faidas = useStore((s) => s.faidas);
  const reminder = useStore((s) => s.profile.reminder);
  const book = useStore((s) => (r ? s.books[r.bookId] : undefined));
  const entry = useStore((s) => (r ? s.shelf[r.bookId] : undefined));
  if (!r || !book || !entry) return null;

  const streak = computeStreak(sessions.map((x) => x.day), dayKey());
  const note = faidas.find((f) => f.id === r.faidaIds[0]);
  const repairing = !!streak.repair;
  const boostPts = r.boosted ? Math.round(r.counted * 0.5) : 0;

  return (
    <Screen edges={['top', 'bottom']} gap={20}
      footer={
        <View style={{ gap: 4 }}>
          <PrimaryButton label="رجوع لليوم" onPress={() => router.dismissTo('/')} />
          <TextButton onPress={() => router.replace('/library')} style={{ alignSelf: 'center' }}><Txt size={15} weight={600} color={t.mu}>مكتبتي</Txt></TextButton>
        </View>
      }>
      <Glow size={460} top={-60} opacity={0.18} />
      <Rise lead style={{ alignItems: 'center', gap: 4, paddingTop: 40 }}>
        <Txt size={14} weight={800} color={t.amt} center>جلسة محفوظة</Txt>
        <Txt size={44} weight={800} center lh={1.2}>+{r.gain} صفحة</Txt>
        <Txt size={14} color={t.mu} center>باقي {entry.pages - entry.page} صفحة على نهاية {book.title}</Txt>
      </Rise>

      <Rise delay={70}><Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: t.am, alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 14px rgba(255,178,63,0.3)' }}>
          <Txt size={20} weight={800} color={t.onam} center lh={1.2}>{repairing ? `${streak.repair!.progress}/3` : streak.current}</Txt>
        </View>
        <Txt size={14} style={{ flex: 1 }}>
          {repairing
            ? `يوم ${streak.repair!.progress} من 3 لاسترجاع سلسلة الـ${streak.repair!.target}`
            : streak.restored ? `رجعت لك سلسلتك! صارت ${streak.current} يوم.`
            : `سلسلتك صارت ${streak.current} يوم.${reminder ? ` بكرة نذكّرك ${reminder} م.` : ''}`}
        </Txt>
      </Card></Rise>

      {r.boosted || r.overCap ? (
        <Rise delay={120}><Card style={{ gap: 8 }}>
          <Row label="صفحات" value={`+${r.counted}`} />
          {r.boosted ? <Row label="دفعة العائد ×1.5" value={`+${boostPts}`} accent /> : null}
          {r.overCap ? <Row label="فوق الحد المعقول · ما انحسبت" value={`−${r.gain - r.counted}`} muted /> : null}
        </Card></Rise>
      ) : null}

      {note ? (
        <Rise delay={120}><Card tint style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt size={13} weight={800}>فائدتك · صفحة {note.page}</Txt>
            <TextButton onPress={() => Share.share({ message: `«${note.text}»\n— ${book.title}، صفحة ${note.page}\n\nمن تدبّر` })}>شارك</TextButton>
          </View>
          <Txt size={16} weight={400} lh={1.7}>{note.text}</Txt>
        </Card></Rise>
      ) : null}
    </Screen>
  );
}

function Row({ label, value, accent, muted }: { label: string; value: string; accent?: boolean; muted?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Txt size={14} color={muted ? t.mu : t.tx2}>{label}</Txt>
      <Txt size={14} weight={800} color={accent ? t.amt : muted ? t.mu : t.tx}>{value}</Txt>
    </View>
  );
}
