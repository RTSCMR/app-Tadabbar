import { Fragment, ReactNode, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View, ViewStyle } from 'react-native';
import { countLabel, dayWord } from '@/domain/arabic';
import { WEEK_DAYS } from '@/domain/dates';
import type { StreakResult } from '@/domain/streak';
import type { WeekDay } from '@/hooks/useToday';
import { ease, radius, useTheme } from '@/theme';
import { useReducedMotion } from './Motion';
import { H2, Meta, Num, Txt } from './Txt';

const LINK = 28;
const PROTECTED = 'rgba(255,182,46,0.35)';

/** This week as a chain: a lit link for each day you read, joined to the next while the streak holds. */
export function StreakWeek({ week, arriving }: { week: WeekDay[]; arriving?: boolean }) {
  const t = useTheme();
  const read = week.filter((w) => w.read).length;
  const covered = week.filter((w) => w.protected).length;
  const label = `هالأسبوع قرأت ${countLabel(read, 'يوم واحد', 'يومين', 'أيام', 'يوم')}`
    + (covered ? `، و${countLabel(covered, 'يوم', 'يومين', 'أيام')} حماية` : '');
  return (
    <View style={{ flexDirection: 'row' }} accessible accessibilityRole="image" accessibilityLabel={label}>
      {week.map((w, i) => {
        const prev = week[i - 1];
        const joined = !!prev && (prev.read || prev.protected) && (w.read || w.protected);
        const arrives = arriving && w.isToday && w.read;
        return (
          <Fragment key={w.day}>
            {i ? (
              <View style={{ width: 8, height: 8, marginTop: (LINK - 8) / 2, backgroundColor: !joined ? 'transparent' : prev.read && w.read ? t.am : PROTECTED }} />
            ) : null}
            <View style={{ flex: 1, gap: 6 }}>
              <View style={{
                height: LINK, borderRadius: radius.inner, overflow: 'hidden',
                backgroundColor: arrives ? t.tr : w.read ? t.am : w.protected ? PROTECTED : w.isToday ? 'transparent' : t.tr,
                borderWidth: w.isToday && !w.read ? 2 : 0, borderColor: t.am,
              }}>
                {arrives ? <Arriving color={t.am} /> : null}
              </View>
              <Txt size={13} weight={w.isToday ? 700 : 400} color={w.isToday ? t.tx : t.mu} center lh={1.4} numberOfLines={1}>
                {w.isToday ? 'اليوم' : WEEK_DAYS[i]}
              </Txt>
            </View>
          </Fragment>
        );
      })}
    </View>
  );
}

/** Today's link lighting up, from the side of yesterday. */
function Arriving({ color }: { color: string }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 520, delay: 420, easing: Easing.bezier(...ease.out), useNativeDriver: true }).start();
  }, [v]);
  return (
    <Animated.View style={{ flex: 1, backgroundColor: color, transformOrigin: 'right', opacity: reduced ? v : 1, transform: [{ scaleX: reduced ? 1 : v }] }} />
  );
}

/** The streak, said loudly: the count, the longest one, and this week's chain. */
export function StreakPanel({ streak, week, value, title, sub, arriving, children, style }: {
  streak: StreakResult; week: WeekDay[];
  /** In place of the count, its words and the longest streak. */
  value?: string; title?: string; sub?: string;
  arriving?: boolean; children?: ReactNode; style?: ViewStyle;
}) {
  const t = useTheme();
  const { current, longest } = streak;
  const best = longest > current ? `الأطول ${longest}` : current >= 3 ? 'هذي أطول سلسلة لك' : null;
  const line = sub ?? best;
  const count = value ?? String(current);
  return (
    <View style={[{ backgroundColor: t.s1, borderRadius: radius.control, padding: 18, gap: 18 }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Num size={count.length > 2 ? 60 : 76}>{count}</Num>
        <View style={{ flex: 1 }}>
          <H2>{title ?? (current ? `${dayWord(current)} ورا بعض` : 'سلسلتك تبدأ اليوم')}</H2>
          {line ? <Meta color={t.tx2}>{line}</Meta> : null}
        </View>
      </View>
      <StreakWeek week={week} arriving={arriving} />
      {children}
    </View>
  );
}

/** The count beside your picture, seen as soon as the app opens. Its dash is lit once you read today. */
export function StreakChip({ streak, onPress }: { streak: StreakResult; onPress: () => void }) {
  const t = useTheme();
  if (!streak.current) return null;
  const days = countLabel(streak.current, 'يوم واحد', 'يومين', 'أيام', 'يوم');
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      accessibilityLabel={`سلسلتك ${days}، ${streak.readToday ? 'وقرأت اليوم' : 'وما قرأت اليوم للحين'}`}
      style={({ pressed }) => ({
        height: 44, paddingHorizontal: 14, borderRadius: radius.control, backgroundColor: t.s2,
        flexDirection: 'row', alignItems: 'center', gap: 9, opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ width: 20, height: 9, borderRadius: 4.5, borderWidth: 2, borderColor: t.am, backgroundColor: streak.readToday ? t.am : 'transparent' }} />
      <Txt head size={18} weight={800} lh={1.4}>{streak.current}</Txt>
    </Pressable>
  );
}
