/** Local calendar-day helpers. A "day key" is YYYY-MM-DD in the device's time zone. */
export type DayKey = string;

export function dayKey(d: Date = new Date()): DayKey {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDay(k: DayKey): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // noon avoids DST edge cases
}

export function addDays(k: DayKey, n: number): DayKey {
  const d = parseDay(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

export function daysBetween(a: DayKey, b: DayKey): number {
  return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000);
}

/** The Saudi week starts on Saturday. Returns the Saturday that opens k's week. */
export function weekStart(k: DayKey): DayKey {
  const dow = parseDay(k).getDay(); // 0 Sun … 6 Sat
  return addDays(k, -((dow + 1) % 7));
}

/** Short Arabic day initials, Saturday first. */
export const WEEK_DAYS = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'] as const;

const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

export const dayName = (k: DayKey) => AR_DAYS[parseDay(k).getDay()];
export const shortDate = (k: DayKey) => {
  const d = parseDay(k);
  return `${d.getDate()} ${AR_MONTHS[d.getMonth()]}`;
};
export const longDate = (k: DayKey) => `${dayName(k)}، ${shortDate(k)}`;
export const monthName = (m: number) => AR_MONTHS[m];
