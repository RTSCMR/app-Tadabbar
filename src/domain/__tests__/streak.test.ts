import { addDays } from '../dates';
import { computeStreak } from '../streak';

const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));

describe('computeStreak', () => {
  it('is empty with no reading', () => {
    expect(computeStreak([], '2026-11-27').current).toBe(0);
  });

  it('counts consecutive days and keeps today open', () => {
    const r = computeStreak(range('2026-11-20', 7), '2026-11-27'); // 20..26, today 27 unread
    expect(r.current).toBe(7);
    expect(r.readToday).toBe(false);
    expect(r.daysAway).toBe(1);
  });

  it('spends a protection day on a single miss (the Monday case)', () => {
    // week starting Sat 2026-11-21: read Sat, Sun, skip Mon 23, read Tue..Thu
    const days = ['2026-11-21', '2026-11-22', '2026-11-24', '2026-11-25', '2026-11-26'];
    const r = computeStreak(days, '2026-11-26');
    expect(r.current).toBe(5);
    expect(r.protectedDays).toEqual(['2026-11-23']);
    expect(r.protectionsLeftThisWeek).toBe(1);
  });

  it('breaks after protections run out in a week', () => {
    const days = ['2026-11-21', '2026-11-25', '2026-11-26']; // miss 22, 23, 24 in one week
    const r = computeStreak(days, '2026-11-26');
    expect(r.current).toBe(2);
    expect(r.repair).toEqual({ target: 1, progress: 2 });
  });

  it('a returner who was away 12 days gets the old streak back after 3 days in a row', () => {
    const before = range('2026-10-20', 23); // 23-day streak ending 11-11
    const away = '2026-11-24';
    let r = computeStreak(before, away);
    expect(r.current).toBe(0);
    expect(r.repair).toEqual({ target: 23, progress: 0 });
    expect(r.longest).toBe(23);

    r = computeStreak([...before, '2026-11-24', '2026-11-25'], '2026-11-25');
    expect(r.repair).toEqual({ target: 23, progress: 2 });

    r = computeStreak([...before, '2026-11-24', '2026-11-25', '2026-11-26'], '2026-11-26');
    expect(r.repair).toBeNull();
    expect(r.restored).toBe(true);
    expect(r.current).toBe(26);
  });

  it('does not restore after the repair window', () => {
    const before = range('2026-01-01', 10);
    const back = range('2026-04-01', 3);
    const r = computeStreak([...before, ...back], '2026-04-03');
    expect(r.current).toBe(3);
    expect(r.restored).toBe(false);
  });
});
