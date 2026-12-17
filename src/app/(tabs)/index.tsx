import { router } from 'expo-router';
import { Pressable, ScrollView, Share, View } from 'react-native';
import {
  Avatar, BookCover, Card, IconPlus, Logo, PrimaryButton, Progress, Screen, SectionTitle, TextButton, Txt,
} from '@/components';
import { inviteMessage } from '@/data/invite';
import { pct, useStore } from '@/data/store';
import { dayName, WEEK_DAYS } from '@/domain/dates';
import { useToday } from '@/hooks/useToday';
import { useTheme } from '@/theme';

export default function Today() {
  const t = useTheme();
  const d = useToday();
  const name = useStore((s) => s.profile.name);
  const goalMins = useStore((s) => s.profile.sessionMinutes);
  const setCurrent = useStore((s) => s.setCurrent);
  const dismissed = useStore((s) => s.dismissed);
  const dismiss = useStore((s) => s.dismiss);
  const boostLeft = useStore((s) => s.returnerBoostLeft);
  const { streak, fresh, returning, current } = d;

  const greeting = returning ? `أهلًا بعودتك يا ${name}` : fresh ? `أهلًا ${name}` : new Date().getHours() < 12 ? `صباح الخير، ${name}` : `مساء النور، ${name}`;
  const sub = streak.readToday ? 'قرأت اليوم · سلسلتك بأمان' : fresh ? 'أسبوعك الأول' : returning ? 'جلسة صغيرة اليوم تكفي' : 'جلسة اليوم ما بدأت';
  const cameBack = !streak.readToday && (streak.daysAway ?? 0) >= 7;
  const page = current?.entry.page ?? 0;
  const cta = !current ? '' : cameBack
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
    <Screen gap={24} style={{ paddingBottom: 120 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Logo height={30} />
        <Pressable onPress={() => router.navigate('/me')} accessibilityLabel="صفحتي">
          <Avatar letter={name.slice(0, 1) || 'ق'} ring />
        </Pressable>
      </View>

      <View style={{ gap: 2 }}>
        <Txt size={30} weight={700} lh={1.35}>{greeting}</Txt>
        <Txt size={15} color={t.mu}>{sub}</Txt>
      </View>

      {/* Shelf: switch between books you're reading */}
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Txt size={20} weight={700} lh={1.35}>رفّك</Txt>
          <Txt size={13} color={t.mu}>{d.reading.length === 1 ? 'كتاب واحد' : d.reading.length === 2 ? 'كتابين' : `${d.reading.length} كتب`}</Txt>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -22, borderBottomWidth: 2, borderColor: t.ln2 }}
          contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 10, gap: 14, alignItems: 'flex-end' }}>
          {d.reading.map(({ entry, book }) => {
            const sel = current?.entry.bookId === entry.bookId;
            const p = pct(entry);
            return (
              <Pressable key={entry.bookId} onPress={() => setCurrent(entry.bookId)} accessibilityRole="tab" accessibilityState={{ selected: sel }}
                accessibilityLabel={`${book.title}، ${p}%`} style={{ width: 64, alignItems: 'center', gap: 6, paddingBottom: 8 }}>
                <BookCover book={book} width={sel ? 54 : 46} height={sel ? 80 : 68}
                  style={{ boxShadow: sel ? '0 8px 18px rgba(0,0,0,0.35), 0 0 18px rgba(255,178,63,0.25)' : undefined }} />
                <View style={{ width: '100%', flexDirection: 'row' }}><Progress value={p} height={3} color={sel ? t.am : t.mu} /></View>
                <Txt size={13} weight={sel ? 800 : 400} color={sel ? t.tx : t.mu} center lh={1.2}>{p}%</Txt>
              </Pressable>
            );
          })}
          <Pressable onPress={() => router.push('/add-book')} style={{ width: 64, alignItems: 'center', gap: 6, paddingBottom: 8 }}>
            <View style={{ width: 46, height: 68, borderRadius: 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.ln2, alignItems: 'center', justifyContent: 'center' }}>
              <IconPlus color={t.mu} size={22} />
            </View>
            <View style={{ height: 3 }} />
            <Txt size={13} weight={700} color={t.mu} center lh={1.2}>أضف كتاب</Txt>
          </Pressable>
        </ScrollView>
      </View>

      {cameBack ? (
        <View style={{ gap: 4 }}>
          <Txt size={22} weight={700} center>غبت {streak.daysAway} يوم، ولا بأس.</Txt>
          <Txt size={14} color={t.mu} center>ما تحتاج تبدأ من جديد. هذا وين وقفت:</Txt>
        </View>
      ) : null}

      {current ? (
        <View style={{ alignItems: 'center', gap: 16 }}>
          <BookCover book={current.book} width={132} height={194} showAuthor glow />
          <View style={{ alignItems: 'center', gap: 2 }}>
            <Txt size={22} weight={700} center>{current.book.title}</Txt>
            <Txt size={13} color={t.mu} center>صفحة {current.entry.page} من {current.entry.pages}</Txt>
          </View>
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Progress value={pct(current.entry)} />
            <Txt size={13} weight={800} color={t.amt} style={{ minWidth: 34, textAlign: 'left', fontVariant: ['tabular-nums'] }}>{pct(current.entry)}%</Txt>
          </View>
          <PrimaryButton label={cta} onPress={() => router.push('/session')} style={{ alignSelf: 'stretch' }} />
          <TextButton onPress={() => router.push({ pathname: '/log', params: { manual: '1' } })} style={{ marginTop: -6 }}>
            <Txt size={14} weight={700} color={t.mu}>قريت بدون مؤقت؟ <Txt size={14} weight={700} color={t.amt}>سجّل</Txt></Txt>
          </TextButton>
        </View>
      ) : (
        <Card dashed style={{ alignItems: 'center', paddingVertical: 28 }}>
          <Txt size={18} weight={700} center>وش تقرأ الحين؟</Txt>
          <Txt size={14} color={t.mu} center>أضف كتاب وابدأ أول جلسة.</Txt>
          <PrimaryButton label="أضف كتاب" onPress={() => router.push('/add-book')} style={{ alignSelf: 'stretch' }} />
        </Card>
      )}

      {boostLeft > 0 ? (
        <Card tint style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: t.am, alignItems: 'center', justifyContent: 'center' }}>
            <Txt size={13} weight={800} color={t.onam} center lh={1.2}>×1.5</Txt>
          </View>
          <Txt size={13} style={{ flex: 1 }}><Txt size={13} weight={800}>دفعة العائد. </Txt>صفحاتك تنحسب مرة ونص {boostLeft === 1 ? 'لجلستك الجاية' : `لـ${boostLeft} جلسات الجاية`}.</Txt>
        </Card>
      ) : null}

      {/* Streak */}
      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Txt size={28} weight={700} lh={1.1} style={{ fontVariant: ['tabular-nums'] }}>{streak.current}</Txt>
            <Txt size={14} color={t.mu}>{streak.repair && streak.current < 3 ? `يوم · الأطول ${streak.longest}` : 'يوم ورا بعض'}</Txt>
          </View>
          {!fresh && !streak.repair ? <Txt size={13} color={t.mu}>حماية {2 - streak.protectionsLeftThisWeek} من 2</Txt> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {d.week.map((w, i) => (
            <View key={w.day} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <View style={{
                width: '100%', height: 22, borderRadius: 6,
                backgroundColor: w.read ? t.am : w.protected ? 'rgba(255,178,63,0.3)' : w.isToday ? 'transparent' : t.tr,
                borderWidth: w.isToday && !w.read ? 1.5 : 0, borderStyle: 'dashed', borderColor: t.am,
                boxShadow: w.read ? '0 0 10px rgba(255,178,63,0.55)' : undefined,
              }} />
              <Txt size={13} weight={w.isToday ? 800 : 400} color={w.isToday ? t.tx : w.future ? t.dim : t.mu} center lh={1.2}>
                {w.isToday ? 'اليوم' : WEEK_DAYS[i]}
              </Txt>
            </View>
          ))}
        </View>
        <Txt size={13} color={t.tx2}>{streakNote}</Txt>
        {showTip && protectedThisWeek ? (
          <Card tint style={{ gap: 6 }}>
            <Txt size={14} weight={800}>فاتك يوم {dayName(protectedThisWeek.day)}، واستخدمنا لك يوم حماية</Txt>
            <Txt size={13} color={t.tx2}>
              عشان ما تنقطع سلسلتك. عندك يومين حماية كل أسبوع، {streak.protectionsLeftThisWeek ? 'وباقي لك واحد.' : 'وخلصت حمايات هالأسبوع.'}
            </Txt>
            <Pressable onPress={() => dismiss(tipKey)} style={{ alignSelf: 'flex-start', backgroundColor: t.s1, borderRadius: 999, paddingHorizontal: 18, minHeight: 36, justifyContent: 'center' }}>
              <Txt size={13} weight={700}>فهمت</Txt>
            </Pressable>
          </Card>
        ) : null}
        {streak.repair ? (
          <Card tint style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={{
                  width: 10, height: 10, borderRadius: 5, backgroundColor: i < streak.repair!.progress ? t.am : t.tr,
                  boxShadow: i < streak.repair!.progress ? '0 0 6px rgba(255,178,63,0.6)' : undefined,
                }} />
              ))}
            </View>
            <Txt size={13} style={{ flex: 1 }}>ارجع 3 أيام ورا بعض وترجع لك سلسلة الـ{streak.repair.target} يوم.</Txt>
          </Card>
        ) : null}
      </Card>

      {/* Challenges teaser */}
      {fresh ? (
        <Card style={{ gap: 6 }}>
          {/* You, and two empty seats waiting for friends */}
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.am, alignItems: 'center', justifyContent: 'center', zIndex: 2, boxShadow: `0 0 0 3px ${t.s1}` }}>
              <Txt size={15} weight={800} color={t.onam} center lh={1.2}>{name.slice(0, 1) || 'ق'}</Txt>
            </View>
            {[1, 0].map((z) => (
              <View key={z} style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.ln2, backgroundColor: t.s1, marginRight: -8, zIndex: z }} />
            ))}
          </View>
          <Txt size={18} weight={700} lh={1.4}>بعد أسبوع تقدر تتحدى ربعك</Txt>
          <Txt size={13} color={t.mu}>خلك على جلساتك هالأسبوع، وبعدها تنفتح لك الحلقات وتبادل الفوائد.</Txt>
          <TextButton onPress={() => Share.share({ message: inviteMessage(current?.book.title) })}>ادعُ صديق من الحين</TextButton>
        </Card>
      ) : (
        <>
          <SectionTitle title="تحدياتك" action={<TextButton onPress={() => router.navigate('/challenges')}>الكل</TextButton>} />
          <Card dashed style={{ gap: 6 }}>
            <Txt size={15} weight={700}>ما عندك تحدي للحين</Txt>
            <Txt size={13} color={t.mu}>ادعُ أحد يقرأ معك، أو ادخل حلقة عامة مع قرّاء جدد.</Txt>
            <TextButton onPress={() => router.navigate('/challenges')}>شوف التحديات</TextButton>
          </Card>
        </>
      )}
      <Txt size={13} color={t.dim} center>هدف الجلسة {goalMins} دقيقة · قرأت اليوم {d.minutesToday} دقيقة</Txt>
    </Screen>
  );
}
