import { useMemo, useState } from 'react';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { Linking, Pressable, Share, View } from 'react-native';
import { Avatar, Card, Chip, Dialog, Divider, IconChevron, PRESS_SCALE, Screen, Segmented, TextButton, Txt } from '@/components';
import { inviteMessage } from '@/data/invite';
import { useStore } from '@/data/store';
import { PRIVACY_URL, SUPPORT_EMAIL, SUPPORT_URL } from '@/data/links';
import { dayKey, monthName, parseDay } from '@/domain/dates';
import { formatMinutes, heatmap, pagesPerWeek } from '@/domain/stats';
import { computeStreak } from '@/domain/streak';
import { useTheme } from '@/theme';

export default function Me() {
  const t = useTheme();
  const profile = useStore((s) => s.profile);
  const sessions = useStore((s) => s.sessions);
  const faidas = useStore((s) => s.faidas);
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const { setProfile, reset } = useStore.getState();
  const [editGoal, setEditGoal] = useState(false);
  const [askReset, setAskReset] = useState(false);
  const today = dayKey();
  const year = parseDay(today).getFullYear();

  const d = useMemo(() => {
    const streak = computeStreak(sessions.map((s) => s.day), today);
    const done = Object.values(shelf).filter((e) => e.status === 'done' && e.finishedAt?.startsWith(String(year)));
    const heat = heatmap(sessions, today);
    const bars = pagesPerWeek(sessions, today);
    return {
      streak, done, heat, bars,
      heatDays: heat.flat().filter((c) => c.minutes > 0).length,
      totalMin: sessions.reduce((a, s) => a + s.minutes, 0),
      maxBar: Math.max(1, ...bars),
    };
  }, [sessions, shelf, today, year]);

  const joined = parseDay(profile.joinedAt);
  const level = (m: number) => (m === 0 ? t.tr : m < 15 ? 'rgba(255,178,63,0.35)' : m < 35 ? 'rgba(255,178,63,0.65)' : t.am);

  return (
    <Screen style={{ paddingBottom: 120 }} gap={22}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar letter={profile.name.slice(0, 1) || 'ق'} size={60} ring />
        <View style={{ flex: 1 }}>
          <Txt size={22} weight={700}>{profile.name}</Txt>
          <Txt size={13} color={t.mu}>يقرأ مع تدبّر من {monthName(joined.getMonth())} {joined.getFullYear()}</Txt>
        </View>
      </View>
      <Pressable accessibilityRole="button" onPress={() => Share.share({ message: inviteMessage() }).catch(() => {})}
        style={{ height: 48, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.ln2, alignItems: 'center', justifyContent: 'center' }}>
        <Txt size={14} weight={700} color={t.amt} center>شارك تدبّر مع صديق</Txt>
      </Pressable>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[
          { v: d.done.length, l: 'كتب خلّصتها' },
          { v: d.streak.longest, l: 'أطول سلسلة' },
          { v: faidas.length, l: 'فائدة' },
        ].map((m) => (
          <Card key={m.l} style={{ flex: 1, alignItems: 'center', gap: 0, padding: 12 }}>
            <Txt size={26} weight={700} center lh={1.2}>{m.v}</Txt>
            <Txt size={13} color={t.mu} center>{m.l}</Txt>
          </Card>
        ))}
      </View>

      <View style={{ gap: 12 }}>
        <Txt size={20} weight={700} lh={1.35}>فوائدي</Txt>
        {faidas.slice(0, 5).map((f) => (
          <Card key={f.id} style={{ gap: 6 }}>
            <Txt size={15} lh={1.8}>«{f.text}»</Txt>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Txt size={13} color={t.mu}>{books[f.bookId]?.title} · صفحة {f.page}</Txt>
              <TextButton onPress={() => Share.share({ message: `«${f.text}»\n— ${books[f.bookId]?.title}، صفحة ${f.page}\n\nمن تدبّر` })}>شارك</TextButton>
            </View>
          </Card>
        ))}
        {!faidas.length ? <Txt size={14} color={t.mu}>أول فائدة تكتبها بعد جلسة بتطلع هنا.</Txt> : null}
      </View>

      <Card style={{ gap: 14 }}>
        <Txt size={20} weight={700} lh={1.35}>قراءتك</Txt>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={13} color={t.mu}>آخر 12 أسبوع</Txt>
          <Txt size={13} weight={700}>{d.heatDays} يوم قراءة</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="image" accessibilityLabel={`قرأت ${d.heatDays} يوم في آخر 12 أسبوع`}>
          {d.heat.map((wk, i) => (
            <View key={i} style={{ flex: 1, gap: 4 }}>
              {wk.map((c) => <View key={c.day} style={{ aspectRatio: 1, borderRadius: 3, backgroundColor: c.future ? 'transparent' : level(c.minutes) }} />)}
            </View>
          ))}
        </View>
        <Divider />
        <Txt size={13} color={t.mu}>صفحاتك بالأسبوع</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 70 }}>
          {d.bars.map((b, i) => (
            <View key={i} style={{ flex: 1, height: Math.max(3, (b / d.maxBar) * 70), borderRadius: 3, backgroundColor: i === d.bars.length - 1 ? t.am : t.ln2 }} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={13} color={t.dim}>قبل 8 أسابيع</Txt>
          <Txt size={13} color={t.dim}>هالأسبوع</Txt>
        </View>
        <Divider />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={14} color={t.tx2}>إجمالي وقت القراءة</Txt>
          <Txt size={14} weight={800}>{formatMinutes(d.totalMin)}</Txt>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={14} color={t.tx2}>هدف {year}</Txt>
          <Txt size={14} weight={800}>{d.done.length} من {profile.yearGoal} كتاب</Txt>
        </View>
      </Card>

      {d.done.length ? (
        <View style={{ gap: 10 }}>
          <Txt size={15} weight={700}>أنهيتها في {year}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {d.done.map((e) => books[e.bookId] && (
              <View key={e.bookId} style={{ width: 52, height: 76, borderRadius: 4, backgroundColor: books[e.bookId].cover, padding: 5 }}>
                <Txt size={9} weight={700} color={books[e.bookId].ink} lh={1.3} numberOfLines={4}>{books[e.bookId].title}</Txt>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <Card style={{ gap: 16 }}>
        <Pressable onPress={() => setEditGoal((v) => !v)} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={15} weight={700}>الهدف</Txt>
          <Txt size={14} color={t.amt} weight={700}>{profile.weeklyDays} أيام · {profile.sessionMinutes} دقيقة</Txt>
        </Pressable>
        {editGoal ? (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {[2, 3, 4, 5, 7].map((n) => <Chip key={n} label={`${n} أيام`} selected={profile.weeklyDays === n} onPress={() => setProfile({ weeklyDays: n })} />)}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {[10, 20, 30, 45].map((n) => <Chip key={n} label={`${n} د`} selected={profile.sessionMinutes === n} onPress={() => setProfile({ sessionMinutes: n })} />)}
            </View>
          </View>
        ) : null}
        <Divider />
        <View style={{ gap: 8 }}>
          <Txt size={15} weight={700}>المظهر</Txt>
          <Segmented options={[['night', 'ليلي'], ['day', 'نهاري'], ['system', 'حسب الجهاز']]} value={profile.theme} onChange={(theme) => setProfile({ theme })} />
        </View>
      </Card>

      <Card style={{ gap: 0, paddingVertical: 6 }}>
        <Txt size={13} color={t.mu} style={{ paddingTop: 8, paddingBottom: 4 }}>بياناتك كلها على جهازك. ما فيه حسابات، ولا نرفع كتبك وفوائدك وصورك لأي مكان.</Txt>
        <LinkRow label="سياسة الخصوصية" onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL).catch(() => {})} />
        <Divider />
        <LinkRow label="الدعم والأسئلة" onPress={() => WebBrowser.openBrowserAsync(SUPPORT_URL).catch(() => {})} />
        <Divider />
        <LinkRow label="راسلنا" hint={SUPPORT_EMAIL} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => {})} />
      </Card>

      <TextButton onPress={() => setAskReset(true)} style={{ alignSelf: 'center' }}><Txt size={13} color={t.dim}>مسح بياناتي من هالجهاز</Txt></TextButton>
      <Dialog visible={askReset} title="تمسح كل شي؟" body="كتبك وجلساتك وفوائدك على هالجهاز بتنمسح، وترجع لشاشة البداية."
        confirm="امسح" cancel="لا" onCancel={() => setAskReset(false)} onConfirm={() => { setAskReset(false); reset(); }} />
      <Txt size={13} color={t.dim} center>تدبّر {Constants.expoConfig?.version ?? ''}</Txt>
    </Screen>
  );
}

function LinkRow({ label, hint, onPress }: { label: string; hint?: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
      <View style={{ flex: 1 }}>
        <Txt size={15} weight={700}>{label}</Txt>
        {hint ? <Txt size={13} color={t.mu}>{hint}</Txt> : null}
      </View>
      <IconChevron color={t.mu} />
    </Pressable>
  );
}
