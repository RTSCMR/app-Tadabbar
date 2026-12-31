import { countLabel, dayWord } from '../arabic';

describe('dayWord', () => {
  it('uses the plural only from 3 to 10', () => {
    expect([0, 1, 2, 3, 10, 11, 100].map(dayWord)).toEqual(['يوم', 'يوم', 'يوم', 'أيام', 'أيام', 'يوم', 'يوم']);
  });
});

describe('countLabel', () => {
  it('counts days the way they are said', () => {
    const days = (n: number) => countLabel(n, 'يوم', 'يومين', 'أيام');
    expect([1, 2, 4, 10, 11].map(days)).toEqual(['يوم', 'يومين', '4 أيام', '10 أيام', '11 يوم']);
  });
});
