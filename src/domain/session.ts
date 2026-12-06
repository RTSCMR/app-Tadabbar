/** Plausibility rules for a logged session. */
export const MAX_PAGES_PER_MINUTE = 2;
export const PAGE_ALLOWANCE = 5;
export const BIG_MINUTES = 240;
export const BIG_PAGES = 120;

export interface SessionCheck {
  gain: number;
  /** Pages that count toward points (capped by what's plausible for the minutes read). */
  countable: number;
  overCap: boolean;
  /** Ask "are you sure?" before saving. */
  confirm: null | 'minutes' | 'pages';
  error: null | 'backwards' | 'beyondBook';
}

export function checkSession(opts: { fromPage: number; toPage: number; minutes: number; totalPages: number }): SessionCheck {
  const { fromPage, toPage, minutes, totalPages } = opts;
  const gain = toPage - fromPage;
  const error = toPage < fromPage ? 'backwards' : toPage > totalPages ? 'beyondBook' : null;
  const cap = Math.floor(Math.max(0, minutes) * MAX_PAGES_PER_MINUTE) + PAGE_ALLOWANCE;
  const countable = Math.max(0, Math.min(gain, cap));
  const confirm = minutes > BIG_MINUTES ? 'minutes' : gain > BIG_PAGES ? 'pages' : null;
  return { gain: Math.max(0, gain), countable, overCap: gain > cap, confirm, error };
}
