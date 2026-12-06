/** Circle (حلقة) scoring: a page is a point, a faida or a discussion reply is 5. */
export const POINTS_PER_PAGE = 1;
export const POINTS_PER_FAIDA = 5;
export const POINTS_PER_REPLY = 5;
export const RETURNER_MULTIPLIER = 1.5;
export const RETURNER_SESSIONS = 3;
/** Days away after which a reader counts as returning. */
export const RETURNER_GAP = 7;

export function sessionPoints(opts: { countablePages: number; faidas: number; returnerBoost: boolean }): number {
  const pages = opts.countablePages * POINTS_PER_PAGE * (opts.returnerBoost ? RETURNER_MULTIPLIER : 1);
  return Math.round(pages) + opts.faidas * POINTS_PER_FAIDA;
}

export interface Ranked<T> { item: T; rank: number }

export function rankBy<T>(items: T[], score: (t: T) => number): Ranked<T>[] {
  const sorted = [...items].sort((a, b) => score(b) - score(a));
  return sorted.map((item, i) => ({ item, rank: i + 1 }));
}
