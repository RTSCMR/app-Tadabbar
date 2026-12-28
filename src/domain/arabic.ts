/** Fold common Arabic letter variants so search ignores hamza/taa-marbuta/alef-maqsura differences. */
export function normalizeArabic(t: string): string {
  return String(t || '')
    .replace(/[ً-ْـ]/g, '') // tashkeel + tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();
}

export function matchesQuery(q: string, ...fields: (string | undefined)[]): boolean {
  const n = normalizeArabic(q);
  if (!n) return true;
  return fields.some((f) => f && normalizeArabic(f).includes(n));
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Arabic-Indic digits as Latin ones, the rest untouched. */
export const foldDigits = (v: string) => v.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));

/** Keep only digits (Arabic-Indic or Latin), convert to Latin, cap length. */
export function digitsOnly(v: string, max = 4): string {
  return foldDigits(String(v))
    .replace(/[^0-9]/g, '')
    .slice(0, max);
}

export function parseIntInput(v: string): number | null {
  const d = digitsOnly(v, 6);
  return d ? parseInt(d, 10) : null;
}

/** Arabic plural-ish counter for common nouns: "يوم/يومين/أيام". */
export function countLabel(n: number, one: string, two: string, few: string, many = one): string {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

/** The word for days after a number that is written on its own: "8 أيام", "12 يوم". */
export const dayWord = (n: number) => (n >= 3 && n <= 10 ? 'أيام' : 'يوم');

/** Keeps "+10", "×1.5" and "1/3" in reading order inside Arabic text, where the sign would jump to the other side. */
export const ltr = (s: string) => `\u2066${s}\u2069`;

/** "دقيقتين", "5 دقايق", "30 دقيقة". */
export const minutesLabel = (n: number) => countLabel(n, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة');
