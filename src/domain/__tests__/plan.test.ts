import type { ShelfEntry } from '@/data/types';
import { dueDay, inPlan, notStarted, planNote, planYearOf, rhythm, whenOf, yearBooks } from '../plan';

const e = (bookId: string, p: Partial<ShelfEntry> = {}): ShelfEntry =>
  ({ bookId, status: 'paused', page: 0, pages: 100, startedAt: '2026-12-01', updatedAt: 1, ...p });

describe('the year being planned', () => {
  it('turns to the next year in the middle of December', () => {
    expect(['2026-12-14', '2026-12-15', '2026-12-31', '2027-01-01', '2027-11-30'].map(planYearOf)).toEqual([2026, 2027, 2027, 2027, 2027]);
  });
});

describe('book states', () => {
  it('tells a book that waits from one put down', () => {
    expect([notStarted(e('a')), notStarted(e('a', { page: 5 })), notStarted(e('a', { status: 'reading' }))]).toEqual([true, false, false]);
    expect([e('a', { status: 'reading', planYear: 2027 }), e('a', { planYear: 2027 }), e('a', { planYear: 2026 }), e('a')].map((x) => whenOf(x, 2027)))
      .toEqual(['now', 'plan', 'later', 'later']);
    expect(inPlan(e('a', { status: 'done', planYear: 2027 }), 2027)).toBe(false);
  });

  it('puts finished books first, then the ones being read, then the plan', () => {
    const { done, ahead } = yearBooks([
      e('plan', { planYear: 2027 }), e('later'), e('low', { status: 'reading', page: 10 }), e('high', { status: 'reading', page: 60 }),
      e('second', { status: 'done', finishedAt: '2027-03-01' }), e('first', { status: 'done', finishedAt: '2027-01-20' }), e('old', { status: 'done', finishedAt: '2026-12-30', planYear: 2027 }),
    ], 2027);
    expect(done.map((x) => x.bookId)).toEqual(['first', 'second']);
    expect(ahead.map((x) => x.bookId)).toEqual(['high', 'low', 'plan']);
  });
});

describe('the goal', () => {
  it('says what a number means in practice', () => {
    expect([1, 5, 6, 10, 12, 24, 52, 100, 365].map(rhythm)).toEqual([
      'كتاب واحد في السنة', 'كتاب كل شهرين تقريبًا', 'كتاب كل شهرين', 'كتاب كل 5 أسابيع تقريبًا', 'كتاب كل شهر', 'كتابين كل شهر',
      'كتاب كل أسبوع تقريبًا', 'كتاب كل 4 أيام تقريبًا', 'كتاب كل يوم تقريبًا',
    ]);
  });

  it('spreads the books over the year, the last one on its last day', () => {
    expect([dueDay(1, 12, 2027), dueDay(12, 12, 2027), dueDay(24, 24, 2028)]).toEqual(['2027-01-31', '2027-12-31', '2028-12-31']);
  });

  it('gives the next date, and only what is left once it has gone by', () => {
    expect(planNote(0, 12, 2027, '2026-12-31')).toBe('أول كتاب موعده 31 يناير.');
    expect(planNote(1, 12, 2027, '2027-02-01')).toBe('كتابك الجاي موعده 2 مارس.');
    expect(planNote(1, 12, 2027, '2027-06-01')).toBe('باقي 11 كتاب لين نهاية السنة. خلّص كتابك الجاي وتقرّب.');
    expect(planNote(12, 12, 2027, '2027-11-01')).toBe('وصلت هدف 2027. كل كتاب بعده زيادة.');
  });
});
