import { checkSession, longerGoal, shorterGoal } from '../session';
import { sessionPoints, rankBy } from '../points';
import { digitsOnly, normalizeArabic, matchesQuery } from '../arabic';

describe('checkSession', () => {
  it('counts a normal session fully', () => {
    const c = checkSession({ fromPage: 148, toPage: 182, minutes: 25, totalPages: 320 });
    expect(c).toMatchObject({ gain: 34, countable: 34, overCap: false, confirm: null, error: null });
  });
  it('caps implausible pages', () => {
    const c = checkSession({ fromPage: 148, toPage: 320, minutes: 20, totalPages: 320 });
    expect(c.countable).toBe(45);
    expect(c.overCap).toBe(true);
    expect(c.confirm).toBe('pages');
  });
  it('flags big minutes and bad pages', () => {
    expect(checkSession({ fromPage: 1, toPage: 10, minutes: 600, totalPages: 50 }).confirm).toBe('minutes');
    expect(checkSession({ fromPage: 10, toPage: 5, minutes: 10, totalPages: 50 }).error).toBe('backwards');
    expect(checkSession({ fromPage: 10, toPage: 60, minutes: 30, totalPages: 50 }).error).toBe('beyondBook');
  });
});

describe('changing the goal mid-session', () => {
  it('moves by five minutes', () => {
    expect(longerGoal(30, 4.5)).toBe(35);
    expect(shorterGoal(30, 4.5)).toBe(25);
  });
  it('counts from now once the goal is behind the reader', () => {
    expect(longerGoal(30, 47.8)).toBe(52);
  });
  it('never sets a goal already passed, below five minutes or past the limit', () => {
    expect(shorterGoal(30, 25)).toBeNull();
    expect(shorterGoal(5, 0)).toBeNull();
    expect(longerGoal(240, 10)).toBeNull();
  });
});

describe('points', () => {
  it('scores pages, faidas and the returner boost', () => {
    expect(sessionPoints({ countablePages: 34, faidas: 1, returnerBoost: false })).toBe(39);
    expect(sessionPoints({ countablePages: 34, faidas: 0, returnerBoost: true })).toBe(51);
  });
  it('overtakes Noura at page 182', () => {
    const people = [{ n: 'نورة', p: 181 + 10 }, { n: 'أنت', p: 182 + 10 }];
    expect(rankBy(people, (x) => x.p)[0].item.n).toBe('أنت');
  });
});

describe('arabic', () => {
  it('normalizes letters for search', () => {
    expect(normalizeArabic('مقدمة ابن خلدون')).toBe('مقدمه ابن خلدون');
    expect(matchesQuery('العادات الذريه', 'العادات الذرية')).toBe(true);
    expect(matchesQuery('أمير', 'الأمير الصغير')).toBe(true);
  });
  it('accepts Arabic-Indic digits', () => {
    expect(digitsOnly('١٨٢')).toBe('182');
    expect(digitsOnly('ص 3٢0x')).toBe('320');
  });
});
