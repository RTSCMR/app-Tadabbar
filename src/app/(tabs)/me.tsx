import { useCallback, useMemo, useState } from 'react';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { router, useFocusEffect } from 'expo-router';
import { Linking, Pressable, Share, View } from 'react-native';
import {
  Avatar, Between, BookCover, BookPanel, DeleteNote, Dialog, H1, H2, H3, IconChevron, LinkButton, Meta, PRESS_SCALE, PrimaryButton, Progress, RowButton, Screen, SecondaryButton, Segmented, StreakPanel, TextButton, Txt,
} from '@/components';
import { deleteAccount, erasePhone, signOut, useAccount } from '@/data/account';
import { fetchBlocks, unblockReader } from '@/data/discussion';
import { inviteMessage } from '@/data/invite';
import { useStore } from '@/data/store';
import { online } from '@/data/supabase';
import { PRIVACY_URL, TERMS_URL, SUPPORT_EMAIL, SUPPORT_URL } from '@/data/links';
import { countLabel } from '@/domain/arabic';
import { dayKey, monthName, parseDay } from '@/domain/dates';
import { planNote, planYearOf } from '@/domain/plan';
import { formatMinutes, heatmap, pagesPerWeek } from '@/domain/stats';
import { useToday } from '@/hooks/useToday';
import { space, useTheme } from '@/theme';

export default function Me() {
  const t = useTheme();
  const profile = useStore((s) => s.profile);
  const sessions = useStore((s) => s.sessions);
  const faidas = useStore((s) => s.faidas);
  const shelf = useStore((s) => s.shelf);
  const books = useStore((s) => s.books);
  const { setProfile } = useStore.getState();
  const { streak, week } = useToday();
  const [editGoal, setEditGoal] = useState(false);
  const [askReset, setAskReset] = useState(false);
  const today = dayKey();
  const year = parseDay(today).getFullYear();

  const d = useMemo(() => {
    const done = Object.values(shelf).filter((e) => e.status === 'done' && e.finishedAt?.startsWith(String(year)));
    const heat = heatmap(sessions, today);
    const bars = pagesPerWeek(sessions, today);
    return {
      done, heat, bars,
      heatDays: heat.flat().filter((c) => c.minutes > 0).length,
      totalMin: sessions.reduce((a, s) => a + s.minutes, 0),
      maxBar: Math.max(1, ...bars),
    };
  }, [sessions, shelf, today, year]);

  const joined = parseDay(profile.joinedAt);
  // From mid-December the goal that was set is the coming year's.
  const planYear = planYearOf(today);
  const planned = profile.goalYear === planYear;
  const goalYear = planned ? planYear : year;
  const finished = goalYear === year ? d.done.length : 0;

  return (
    <Screen style={{ paddingBottom: space.tabs }} gap={24}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Avatar letter={profile.name.slice(0, 1) || 'ق'} size={64} strong />
        <View style={{ flex: 1 }}>
          <H1 size={25}>{profile.name}</H1>
          <Meta>يقرأ مع تدبّر من {monthName(joined.getMonth())} {joined.getFullYear()}</Meta>
        </View>
      </View>

      {online ? <GuestPrompt /> : null}

      <View style={{ gap: 14 }}>
        <StreakPanel streak={streak} week={week} />
        <Txt size={16} lh={1.75} color={t.tx2}>
          {d.done.length ? `خلّصت ${countLabel(d.done.length, 'كتاب واحد', 'كتابين', 'كتب', 'كتاب')} في ${year}` : `ما خلّصت كتاب في ${year} للحين`}
          {faidas.length ? ` · كتبت ${countLabel(faidas.length, 'فائدة وحدة', 'فائدتين', 'فوائد', 'فائدة')}` : ''}
        </Txt>
      </View>
      <SecondaryButton label="شارك تدبّر مع صديق" onPress={() => { Share.share({ message: inviteMessage() }).catch(() => {}); }} />

      <View style={{ gap: 14 }}>
        <H2>فوائدي</H2>
        {faidas.slice(0, 5).map((f) => {
          const b = books[f.bookId];
          if (!b) return null;
          return (
            <BookPanel key={f.id} book={b} spine={10} style={{ paddingTop: 20, paddingBottom: 8, gap: 10 }}>
              <Txt head size={18} weight={600} lh={1.8} color={b.ink}>«{f.text}»</Txt>
              <Between>
                <Txt size={14} weight={600} color={b.ink} style={{ flex: 1 }}>{b.title} · صفحة {f.page}</Txt>
                <DeleteNote note={f} color={b.ink} />
                <LinkButton label="شارك" color={b.ink} onPress={() => { Share.share({ message: `«${f.text}»\n— ${b.title}، صفحة ${f.page}\n\nمن تدبّر` }).catch(() => {}); }} />
              </Between>
            </BookPanel>
          );
        })}
        {!faidas.length ? <Meta size={15}>أول فائدة تكتبها بعد جلسة بتطلع هنا.</Meta> : null}
      </View>

      <H2 style={{ marginTop: 10 }}>قراءتك</H2>
      <View style={{ gap: 14 }}>
        <Between><H3>آخر 12 أسبوع</H3><Meta>{countLabel(d.heatDays, 'يوم', 'يومين', 'أيام')} قراءة</Meta></Between>
        <View style={{ flexDirection: 'row', gap: 5 }} accessible accessibilityRole="image" accessibilityLabel={`قرأت ${countLabel(d.heatDays, 'يوم واحد', 'يومين', 'أيام', 'يوم')} في آخر 12 أسبوع`}>
          {d.heat.map((wk, i) => (
            <View key={i} style={{ flex: 1, gap: 5 }}>
              {wk.map((c) => <Heat key={c.day} level={c.future ? -1 : c.minutes === 0 ? 0 : c.minutes < 15 ? 1 : c.minutes < 35 ? 2 : 3} />)}
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Meta size={13}>أقل</Meta>
          {[0, 1, 2, 3].map((l) => <View key={l} style={{ width: 22 }}><Heat level={l} /></View>)}
          <Meta size={13}>أكثر</Meta>
        </View>
      </View>

      <View style={{ gap: 14 }}>
        <Between><H3>صفحاتك بالأسبوع</H3><Meta>هالأسبوع {d.bars[d.bars.length - 1]} صفحة</Meta></Between>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, height: 120 }} accessible accessibilityRole="image" accessibilityLabel={`صفحاتك آخر 8 أسابيع: ${d.bars.join('، ')}`}>
          {d.bars.map((b, i) => (
            <View key={i} style={{ flex: 1, height: Math.max(4, (b / d.maxBar) * 120), borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: t.tx, opacity: i === d.bars.length - 1 ? 1 : 0.32 }} />
          ))}
        </View>
        <Between><Meta size={13}>قبل 8 أسابيع</Meta><Meta size={13}>هالأسبوع</Meta></Between>
        <Between><Txt size={15}>إجمالي وقت القراءة</Txt><H3>{formatMinutes(d.totalMin)}</H3></Between>
      </View>

      <View style={{ gap: 14 }}>
        <Between><H3>هدف {goalYear}</H3><Meta>{finished} من {profile.yearGoal} كتاب</Meta></Between>
        <Progress value={(finished / Math.max(1, profile.yearGoal)) * 100} />
        <Txt size={15}>{planNote(finished, profile.yearGoal, goalYear, today)}</Txt>
        <LinkButton label={planned ? 'عدّل خطتك' : `خطّط لـ${planYear}`} onPress={() => router.push('/plan')} />
      </View>

      {d.done.length ? (
        <View style={{ gap: 14 }}>
          <H2 style={{ marginTop: 10 }}>أنهيتها في {year}</H2>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {d.done.map((e) => books[e.bookId] && <BookCover key={e.bookId} book={books[e.bookId]} style={{ width: '31.5%', height: 124 }} />)}
          </View>
        </View>
      ) : null}

      <View style={{ gap: 14, marginTop: 10 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: editGoal }} onPress={() => setEditGoal((v) => !v)}
          style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <H3 size={16}>الهدف</H3>
          <Meta>{profile.weeklyDays} أيام · {profile.sessionMinutes} دقيقة</Meta>
        </Pressable>
        {editGoal ? (
          <View style={{ gap: 8 }}>
            <Meta>أيام بالأسبوع</Meta>
            <Segmented label="أيام بالأسبوع" options={[2, 3, 4, 5, 7].map((n) => [n, String(n)])} value={profile.weeklyDays} onChange={(weeklyDays) => setProfile({ weeklyDays })} />
            <Meta>دقائق بالجلسة</Meta>
            <Segmented label="دقائق بالجلسة" options={[10, 20, 30, 45].map((n) => [n, String(n)])} value={profile.sessionMinutes} onChange={(sessionMinutes) => setProfile({ sessionMinutes })} />
          </View>
        ) : null}
        <H3 size={16}>المظهر</H3>
        <Segmented label="المظهر" options={[['night', 'ليلي'], ['day', 'نهاري'], ['system', 'حسب الجهاز']]} value={profile.theme} onChange={(theme) => setProfile({ theme })} />
      </View>

      {online ? <AccountSection /> : null}

      <View>
        {online ? null : <Meta style={{ marginBottom: 6 }}>بياناتك كلها على جهازك. ما فيه حسابات، ولا نرفع كتبك وفوائدك وصورك لأي مكان.</Meta>}
        <LinkRow label="سياسة الخصوصية" onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL).catch(() => {})} />
        {online ? <LinkRow label="شروط الاستخدام" onPress={() => WebBrowser.openBrowserAsync(TERMS_URL).catch(() => {})} /> : null}
        <LinkRow label="الدعم والأسئلة" onPress={() => WebBrowser.openBrowserAsync(SUPPORT_URL).catch(() => {})} />
        <LinkRow label="راسلنا" hint={SUPPORT_EMAIL} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => {})} />
      </View>

      <View>
        <TextButton size={14} onPress={() => setAskReset(true)}>مسح بياناتي من هالجهاز</TextButton>
        <Meta size={13} center>تدبّر {Constants.expoConfig?.version ?? ''}</Meta>
      </View>
      <Dialog visible={askReset} title="تمسح كل شي؟" body="كتبك وجلساتك وفوائدك على هالجهاز بتنمسح، وترجع لشاشة البداية."
        confirm="امسح" cancel="لا" onCancel={() => setAskReset(false)} onConfirm={() => { setAskReset(false); void erasePhone(); }} />
    </Screen>
  );
}

/** One day of the reading map: empty, then three strengths of ink. -1 is a day that hasn't come yet. */
function Heat({ level }: { level: number }) {
  const t = useTheme();
  return <View style={{ height: 14, borderRadius: 4, backgroundColor: level < 0 ? 'transparent' : level ? t.tx : t.tr, opacity: level === 1 ? 0.3 : level === 2 ? 0.6 : 1 }} />;
}

/** Readers you blocked in circles. Shows nothing until there is one. */
function Blocked() {
  const [blocks, setBlocks] = useState<{ user_id: string; name: string }[] | null>(null);
  const load = useCallback(() => { void fetchBlocks().then(setBlocks); }, []);
  useFocusEffect(load);
  if (!blocks?.length) return null;
  return (
    <View style={{ gap: 6, marginTop: 8 }}>
      <H3>المحظورين</H3>
      {blocks.map((b) => (
        <Between key={b.user_id}>
          <Txt size={15} numberOfLines={1} style={{ flex: 1 }}>{b.name || 'قارئ'}</Txt>
          <RowButton label="ألغِ الحظر" accessibilityLabel={`ألغِ حظر ${b.name || 'قارئ'}`} onPress={() => { void unblockReader(b.user_id).then(load); }} />
        </Between>
      ))}
    </View>
  );
}

/** For a reader without an account: what they would lose with the phone, and the way in. */
function GuestPrompt() {
  const { user } = useAccount();
  if (user) return null;
  return (
    <View style={{ gap: 14 }}>
      <View>
        <H3>قراءتك محفوظة على هالجوال بس</H3>
        <Meta size={15}>سجّل عشان ترجع لك لو غيّرته.</Meta>
      </View>
      <PrimaryButton label="سجّل أو ادخل" onPress={() => router.push('/sign-in')} />
    </View>
  );
}

function AccountSection() {
  const t = useTheme();
  const { user, syncing, failed } = useAccount();
  const [ask, setAsk] = useState(false);
  const [problem, setProblem] = useState(false);
  const [linked, setLinked] = useState(false);

  if (!user) {
    return (
      <Dialog visible={linked} title="انحذف حسابك" cancel="تمام" onCancel={() => setLinked(false)}
        body="باقي تدبّر في قائمة التطبيقات المربوطة بـ Apple. تشيله من إعدادات الآيفون: اضغط اسمك، ثم «تسجيل الدخول باستخدام Apple»، ثم تدبّر، وأوقف استخدامه." />
    );
  }
  return (
    <View>
      <H2>حسابك</H2>
      <Txt size={15} lh={1.75}>{user.email}</Txt>
      <Meta>{syncing ? 'نحفظ قراءتك…' : failed ? 'ما قدرنا نحفظ آخر التغييرات. نجرب مرة ثانية لما يرجع النت.' : 'قراءتك محفوظة في حسابك. صور الصفحات تبقى على جوالك.'}</Meta>
      <View style={{ flexDirection: 'row', gap: 24 }}>
        <TextButton size={14} color={t.tx} onPress={() => void signOut()}>سجّل خروج</TextButton>
        <TextButton size={14} color={t.danger} onPress={() => { setProblem(false); setAsk(true); }}>احذف حسابي</TextButton>
      </View>
      <Blocked />
      {problem ? <Txt size={14} color={t.danger}>ما قدرنا نحذف الحساب. تأكد من النت وجرّب مرة ثانية.</Txt> : null}
      <Dialog visible={ask} title="تحذف حسابك؟" body={`ينحذف حسابك وكل اللي محفوظ فيه على طول، وتطلع من حلقاتك. ما نقدر نرجّعه. قراءتك على هالجوال تبقى.${user.apple ? ' بيطلب منك Apple تأكيد أخير.' : ''}`}
        confirm="احذف حسابي" cancel="لا، خلّه" onCancel={() => setAsk(false)}
        onConfirm={() => { setAsk(false); void deleteAccount().then((r) => { setProblem(r === 'failed'); setLinked(r === 'stillLinked'); }); }} />
    </View>
  );
}

function LinkRow({ label, hint, onPress }: { label: string; hint?: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
      <View style={{ flex: 1 }}>
        <H3 size={16}>{label}</H3>
        {hint ? <Meta>{hint}</Meta> : null}
      </View>
      <IconChevron color={t.mu} />
    </Pressable>
  );
}
