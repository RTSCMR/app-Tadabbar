import { dayWord } from '../arabic';

describe('dayWord', () => {
  it('uses the plural only from 3 to 10', () => {
    expect([0, 1, 2, 3, 10, 11, 100].map(dayWord)).toEqual(['يوم', 'يوم', 'يوم', 'أيام', 'أيام', 'يوم', 'يوم']);
  });
});
