import { Circle, groupCircles, isCircleFor, readersLabel, whenLabel } from '../circles';

const circle = (p: Partial<Circle>): Circle => ({
  id: 'c', book_id: 'atomic', title: 'العادات الذرية', author: 'جيمس كلير', pages: 320, cover: '#000000', ink: '#ffffff', isbn: null,
  starts_on: '2026-12-26', ends_on: '2027-01-23', capacity: 50, readers: 0, typical_page: null, joined: false, ...p,
});

it('says when a circle starts', () => {
  const today = '2026-12-25';
  expect(whenLabel('2027-01-10', today)).toBe('تبدأ 10 يناير');
  expect(whenLabel('2026-12-27', today)).toBe('تبدأ الأحد');
  expect(whenLabel('2026-12-26', today)).toBe('تبدأ بكرة');
  expect(whenLabel('2026-12-25', today)).toBe('تبدأ اليوم');
  expect(whenLabel('2026-12-24', today)).toBe('بدأت أمس');
  expect(whenLabel('2026-12-23', today)).toBe('بدأت قبل يومين');
  expect(whenLabel('2026-12-20', today)).toBe('بدأت قبل 5 أيام');
});

it('counts readers in Arabic', () => {
  expect([0, 1, 2, 5, 38].map(readersLabel)).toEqual(['كن أول قارئ', 'قارئ واحد', 'قارئين', '5 قرّاء', '38 قارئ']);
});

it('matches a book by id, isbn or spelling', () => {
  expect(isCircleFor(circle({}), { id: 'atomic', title: 'x' })).toBe(true);
  expect(isCircleFor(circle({ isbn: '978' }), { id: 'g-1', title: 'x', isbn: '978' })).toBe(true);
  expect(isCircleFor(circle({}), { id: 'u-1', title: 'العادات الذريه' })).toBe(true);
  expect(isCircleFor(circle({}), { id: 'u-1', title: 'العادات' })).toBe(false);
});

it('groups circles: your books, running, soon', () => {
  const g = groupCircles([
    circle({ id: 'a' }),
    circle({ id: 'b', book_id: 'shams', title: 'رجال في الشمس', starts_on: '2026-12-25' }),
    circle({ id: 'd', book_id: 'prince', title: 'الأمير الصغير', starts_on: '2026-12-30' }),
  ], [{ id: 'atomic', title: 'العادات الذرية' }], '2026-12-25');
  expect([g.mine, g.running, g.soon].map((x) => x.map((c) => c.id))).toEqual([['a'], ['b'], ['d']]);
});
