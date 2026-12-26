import { router } from 'expo-router';
import { Pressable, ScrollView, View, ViewStyle } from 'react-native';
import {
  Avatar, Between, BookPanel, BookProgress, Card, CircleRow, END, H1, H2, H3, IconPlus, LinkButton, Logo, Meta, Num, PrimaryButton, Screen, SectionTitle, Txt,
} from '@/components';
import { useCircles } from '@/data/circles';
import { featuredFirst, useHome } from '@/data/home';
import { pct, useStore } from '@/data/store';
import { online } from '@/data/supabase';
import { ltr } from '@/domain/arabic';
import { groupCircles } from '@/domain/circles';
import { dayKey, dayName, WEEK_DAYS } from '@/domain/dates';
import { useToday } from '@/hooks/useToday';
import { space, useTheme } from '@/theme';

export default function Today() {
  const t = useTheme();
  const d = useToday();
  const name = useStore((s) => s.profile.name);
  const openSession = useStore((s) => !!s.active && s.active.bookId === s.currentBookId);
  const goalMins = useStore((s) => s.profile.sessionMinutes);
  const setCurrent = useStore((s) => s.setCurrent);
  const dismissed = useStore((s) => s.dismissed);
  const dismiss = useStore((s) => s.dismiss);
  const boostLeft = useStore((s) => s.returnerBoostLeft);
  const { streak, fresh, returning, current } = d;

  const greeting = returning ? `أهلًا بعودتك يا ${name}` : fresh ? `أهلًا ${name}` : new Date().getHours() < 12 ? `صباح الخير، ${name}` : `مساء النور، ${name}`;
  const sub = openSession ? 'جلستك مفتوحة، كمّلها متى ما بغيت' : streak.readToday ? 'قرأت اليوم · سلسلتك بأمان' : fresh ? 'أسبوعك الأول' : returning ? 'جلسة صغيرة اليوم تكفي' : 'جلسة اليوم ما بدأت';
  const cameBack = !streak.readToday && (streak.daysAway ?? 0) >= 7;
  const page = current?.entry.page ?? 0;
  const cta = !current ? '' : openSession ? 'كمّل جلستك' : cameBack
    ? 'جلسة عودة · 10 دقائق بس'
    : !page ? 'ابدأ من أول صفحة' : streak.readToday ? `جلسة ثانية؟ كمّل من صفحة ${page}` : `كمّل من صفحة ${page}`;

  const protectedThisWeek = d.week.find((w) => w.protected);
  const tipKey = protectedThisWeek ? `prot-${protectedThisWeek.day}` : '';
  const showTip = !!protectedThisWeek && !dismissed.includes(tipKey);

  const streakNote = fresh
    ? streak.readToday ? `سلسلتك ${streak.current} ${streak.current === 1 ? 'يوم' : 'أيام'}. بداية حلوة.` : `اقرأ من أي كتاب اليوم وتصير ${streak.current + 1}.`
    : streak.repair
      ? streak.readToday ? 'أول يوم بعد الانقطاع. كمّل بكرة وبعده.' : 'سلسلتك انقطعت، بس تقدر تسترجعها.'
      : streak.readToday ? `سلسلتك ${streak.current} يوم. نشوفك بكرة.` : `اقرأ من أي كتاب اليوم وتصير ${streak.current + 1}.`;

  return (
    <Screen gap={16} style={{ paddingHorizontal: 0, paddingBottom: space.tabs }}>
      <Between style={{ paddingHorizontal: 22 }}>
        <Logo />
        <Pressable onPress={() => router.navigate('/me')} accessibilityRole="button" accessibilityLabel="صفحتي">
          <Avatar letter={name.slice(0, 1) || 'ق'} />
        </Pressable>
      </Between>

      <View style={{ paddingHorizontal: 22 }}>
        <H1 size={27}>{greeting}</H1>
        <Meta size={15}>{sub}</Meta>
      </View>

      <Invitation />

      {cameBack ? (
        <View style={{ paddingHorizontal: 22 }}>
          <H3>غبت {streak.daysAway} يوم، ولا بأس.</H3>
          <Meta>ما تحتاج تبدأ من جديد. هذا وين وقفت:</Meta>
        </View>
      ) : null}

      {/* The open book, with the others you're reading as tabs above it */}
      {current ? (
        <View style={{ paddingHorizontal: 12 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel="الكتب اللي تقرأها"
            contentContainerStyle={{ paddingHorizontal: 34, gap: 6, height: 54, alignItems: 'flex-end' }}>
            {d.reading.map(({ entry, book }) => {
              const sel = current.entry.bookId === entry.bookId;
              return (
                <Pressable key={entry.bookId} onPress={() => setCurrent(entry.bookId)} accessibilityRole="tab" accessibilityState={{ selected: sel }}
                  accessibilityLabel={`${book.title}، ${pct(entry)}%`}
                  style={{ ...tab, height: sel ? 54 : 44, backgroundColor: book.cover }}>
                  <Txt head size={sel ? 14 : 13} weight={700} color={book.ink} center lh={1.4} numberOfLines={1}>{book.title}</Txt>
                </Pressable>
              );
            })}
            <Pressable onPress={() => router.push('/add-book')} accessibilityRole="button" accessibilityLabel="أضف كتاب"
              style={{ ...tab, height: 44, minWidth: 46, backgroundColor: t.s2 }}>
              <IconPlus color={t.tx} />
            </Pressable>
          </ScrollView>

          <BookPanel book={current.book} style={{ paddingTop: 22, paddingBottom: 8, paddingEnd: 20 }}>
            <Txt head size={34} weight={800} lh={1.45} color={current.book.ink}>{current.book.title}</Txt>
            {current.book.author ? <Txt size={16} color={current.book.ink}>{current.book.author}</Txt> : null}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginTop: 20 }}>
              <View style={{ gap: 6 }}>
                <Txt size={14} weight={600} color={current.book.ink}>{page ? 'وقفت عند صفحة' : 'تبدأ من صفحة'}</Txt>
                <Num size={92} color={current.book.ink}>{page || 1}</Num>
              </View>
              <Txt size={14} weight={600} color={current.book.ink} style={{ marginBottom: 8 }}>من {current.entry.pages}</Txt>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, marginBottom: 18 }}>
              <View style={{ flex: 1 }}><BookProgress value={pct(current.entry)} ink={current.book.ink} /></View>
              <Txt head size={14} weight={700} color={current.book.ink} style={{ textAlign: END }}>{pct(current.entry)}%</Txt>
            </View>
            <PrimaryButton label={cta} fill={current.book.ink} ink={current.book.cover} onPress={() => router.push('/session')} />
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/log', params: { manual: '1' } })}
              style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, opacity: pressed ? 0.6 : 1 })}>
              <Txt size={14} weight={600} color={current.book.ink}>قريت بدون مؤقت؟</Txt>
              <View style={{ borderBottomWidth: 1.5, borderColor: current.book.ink }}>
                <Txt size={14} weight={700} color={current.book.ink}>سجّل</Txt>
              </View>
            </Pressable>
          </BookPanel>
        </View>
      ) : (
        <View style={{ paddingHorizontal: 22, gap: 14 }}>
          <View>
            <H2>وش تقرأ الحين؟</H2>
            <Meta size={15}>أضف كتاب وابدأ أول جلسة.</Meta>
          </View>
          <PrimaryButton label="أضف كتاب" onPress={() => router.push('/add-book')} />
        </View>
      )}

      {boostLeft > 0 ? (
        <Card tint style={{ marginHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Num size={32}>{ltr('×1.5')}</Num>
          <Txt size={14} style={{ flex: 1 }}><Txt size={14} weight={700}>دفعة العائد. </Txt>صفحاتك تنحسب مرة ونص {boostLeft === 1 ? 'لجلستك الجاية' : `لـ${boostLeft} جلسات الجاية`}.</Txt>
        </Card>
      ) : null}

      {/* Streak */}
      <View style={{ paddingHorizontal: 22, paddingVertical: 8, gap: 16 }}>
        <Between style={{ alignItems: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
            <Num>{streak.current}</Num>
            <H3>{streak.repair && streak.current < 3 ? `يوم · الأطول ${streak.longest}` : 'يوم ورا بعض'}</H3>
          </View>
          {!fresh && !streak.repair ? <Meta>حماية {2 - streak.protectionsLeftThisWeek} من 2</Meta> : null}
        </Between>
        <View style={{ flexDirection: 'row', gap: 7 }}>
          {d.week.map((w, i) => (
            <View key={w.day} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
              <View style={{
                width: '100%', height: 12, borderRadius: 6,
                backgroundColor: w.read ? t.am : w.protected ? 'rgba(255,182,46,0.35)' : w.isToday ? 'transparent' : t.tr,
                borderWidth: w.isToday && !w.read ? 2 : 0, borderColor: t.am,
                boxShadow: w.read && w.isToday ? `0 0 10px ${t.glow}` : undefined,
              }} />
              <Txt size={13} weight={w.isToday ? 700 : 400} color={w.isToday ? t.tx : t.mu} center lh={1.4}>
                {w.isToday ? 'اليوم' : WEEK_DAYS[i]}
              </Txt>
            </View>
          ))}
        </View>
        <Meta color={t.tx2}>{streakNote}</Meta>
        {showTip && protectedThisWeek ? (
          <Card tint style={{ gap: 4, paddingVertical: 16, paddingBottom: 8 }}>
            <H3 size={15}>فاتك يوم {dayName(protectedThisWeek.day)}، واستخدمنا لك يوم حماية</H3>
            <Meta color={t.tx2}>
              عشان ما تنقطع سلسلتك. عندك يومين حماية كل أسبوع، {streak.protectionsLeftThisWeek ? 'وباقي لك واحد.' : 'وخلصت حمايات هالأسبوع.'}
            </Meta>
            <LinkButton label="فهمت" onPress={() => dismiss(tipKey)} />
          </Card>
        ) : null}
        {streak.repair ? (
          <Card tint style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={{ width: 20, height: 10, borderRadius: 5, backgroundColor: i < streak.repair!.progress ? t.am : t.tr }} />
              ))}
            </View>
            <Txt size={14} lh={1.5} style={{ flex: 1 }}>ارجع 3 أيام ورا بعض وترجع لك سلسلة الـ{streak.repair.target} يوم.</Txt>
          </Card>
        ) : null}
        <Meta>هدف الجلسة {goalMins} دقيقة · قرأت اليوم {d.minutesToday} دقيقة</Meta>
      </View>

      <Announcement />
      <PublicCircles />
    </Screen>
  );
}

const tab: ViewStyle = { maxWidth: 200, paddingHorizontal: 16, borderTopLeftRadius: 10, borderTopRightRadius: 10, alignItems: 'center', justifyContent: 'center' };

/** An invitation opened before the welcome was finished. */
function Invitation() {
  const code = useStore((s) => s.pendingInvite);
  const setPendingInvite = useStore((s) => s.setPendingInvite);
  if (!code || !online) return null;
  return (
    <Card tint style={{ marginHorizontal: 12, gap: 4, paddingBottom: 8 }}>
      <H3 size={15}>عندك دعوة لحلقة خاصة</H3>
      <Between>
        <LinkButton label="افتح الدعوة" onPress={() => router.push({ pathname: '/join', params: { code } })} />
        <LinkButton label="إخفاء" onPress={() => setPendingInvite(null)} />
      </Between>
    </Card>
  );
}

/** One short message from the owner. Gone for good once the reader closes it. */
function Announcement() {
  const { announcement: a } = useHome();
  const dismissed = useStore((s) => s.dismissed);
  const dismiss = useStore((s) => s.dismiss);
  if (!a || dismissed.includes(`news-${a.id}`)) return null;
  const circle = a.circle_id;
  return (
    <Card tint style={{ marginHorizontal: 12, gap: 4, paddingBottom: 8 }}>
      <H3 size={15}>{a.title}</H3>
      {a.body ? <Meta>{a.body}</Meta> : null}
      <Between>
        {circle ? <LinkButton label="شوف الحلقة" onPress={() => router.push({ pathname: '/circles/[id]', params: { id: circle } })} /> : <View />}
        <LinkButton label="إخفاء" onPress={() => dismiss(`news-${a.id}`)} />
      </Between>
    </Card>
  );
}

/** Up to three public circles, the ones on your books first. Shows nothing until there is one. */
function PublicCircles() {
  const { circles } = useCircles();
  const { featured } = useHome();
  const books = useStore((s) => s.books);
  const today = dayKey();
  const open = circles?.filter((c) => !c.invite_code);
  if (!open?.length) return null;
  const g = groupCircles(featuredFirst(open, featured), Object.values(books), today);
  return (
    <View style={{ paddingHorizontal: 22, gap: 14 }}>
      <View>
        <SectionTitle title="حلقات عامة" action={<LinkButton label="الكل" onPress={() => router.push('/circles')} />} />
        <Meta>قرّاء على نفس الكتاب، بنفس الوقت.</Meta>
      </View>
      {[...g.mine, ...g.running, ...g.soon].slice(0, 3).map((c) => <CircleRow key={c.id} circle={c} />)}
    </View>
  );
}
