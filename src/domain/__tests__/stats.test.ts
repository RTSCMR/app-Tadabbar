import { formatMinutes, heatmap, pagesPerWeek } from '../stats';

const s = (day: string, minutes: number, from: number, to: number) => ({ day, minutes, fromPage: from, toPage: to });

describe('stats', () => {
  const today = '2026-12-06'; // Sunday; week starts Sat 12-05
  it('builds a 12-week Saturday-first heatmap ending this week', () => {
    const h = heatmap([s('2026-12-05', 20, 0, 10), s('2026-12-05', 10, 10, 15)], today);
    expect(h).toHaveLength(12);
    expect(h[11][0]).toMatchObject({ day: '2026-12-05', minutes: 30 });
    expect(h[11][2].future).toBe(true);
  });
  it('sums pages per week', () => {
    const w = pagesPerWeek([s('2026-12-05', 20, 0, 10), s('2026-11-30', 20, 10, 40), s('2026-01-01', 5, 0, 99)], today);
    expect(w[7]).toBe(10);
    expect(w[6]).toBe(30);
    expect(w.reduce((a, b) => a + b, 0)).toBe(40);
  });
  it('formats reading time in Arabic', () => {
    expect(formatMinutes(45)).toBe('45 دقيقة');
    expect(formatMinutes(120)).toBe('ساعتين');
    expect(formatMinutes(135)).toBe('2 س 15 د');
  });
});
