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

/** Changing the goal of a session while it runs. */
export const GOAL_STEP = 5;

/** A longer goal. Once the old one is behind the reader, it counts from the minute they are at. Null at the limit. */
export function longerGoal(goal: number, minutesRead: number): number | null {
  const next = Math.max(goal, Math.floor(minutesRead)) + GOAL_STEP;
  return next <= BIG_MINUTES ? next : null;
}

/** A shorter goal, or null when it would already be behind the reader. */
export function shorterGoal(goal: number, minutesRead: number): number | null {
  const next = goal - GOAL_STEP;
  return next >= GOAL_STEP && next > minutesRead ? next : null;
}
