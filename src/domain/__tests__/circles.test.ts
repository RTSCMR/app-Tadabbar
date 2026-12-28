import { agoLabel, chaseLabel, Circle, cleanInviteCode, endedLabel, endsLabel, groupCircles, isCircleFor, nextStation, readersLabel, shortRanking, splitJoined, Standing, Station, whenLabel } from '../circles';

const circle = (p: Partial<Circle>): Circle => ({
  id: 'c', book_id: 'atomic', title: 'العادات الذرية', author: 'جيمس كلير', pages: 320, cover: '#000000', ink: '#ffffff', isbn: null,
  starts_on: '2026-12-26', ends_on: '2027-01-23', capacity: 50, readers: 0, typical_page: null, joined: false, invite_code: null, owner_name: null, ...p,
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

it('reads an invite code the way friends type it', () => {
  expect(cleanInviteCode(' 7k2m-9qxa ')).toBe('7K2M9QXA');
  expect(cleanInviteCode('OIL٢٣٤٥٦')).toBe('01123456');
  expect(cleanInviteCode('7K2M9QX')).toBe('');
  expect(cleanInviteCode('7K2M9QXU')).toBe('');
  expect(cleanInviteCode('رمز')).toBe('');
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

it('keeps circles that are over for the reader apart from the ones still going', () => {
  const running = { joined: true, starts_on: '2026-12-01', ends_on: '2026-12-25' };
  const split = (today: string, finished: { id: string; title: string }[]) => {
    const { going, over } = splitJoined([
      circle({ id: 'a', ...running }),
      circle({ id: 'b', book_id: 'prince', title: 'الأمير الصغير', ...running, ends_on: '2027-01-20' }),
      circle({ id: 'soon', ...running, starts_on: '2027-01-10', ends_on: '2027-02-10' }),
      circle({ id: 'other', ...running, joined: false }),
    ], finished, today);
    return [going, over].map((x) => x.map((c) => c.id));
  };
  expect(split('2026-12-25', [])).toEqual([['a', 'b', 'soon'], []]);
  expect(split('2026-12-25', [{ id: 'atomic', title: 'العادات الذرية' }])).toEqual([['b', 'soon'], ['a']]);
  expect(split('2026-12-26', [])).toEqual([['b', 'soon'], ['a']]);
  expect(endedLabel('2026-12-25')).toBe('انتهت 25 ديسمبر');
});

const reader = (name: string, points: number, rank: number, is_me = false): Standing => ({ user_id: name, name, page: 0, replies: 0, points, rank, is_me });

it('says who is just ahead', () => {
  const [sara, noura, me] = [reader('سارة', 90, 1), reader('نورة', 54, 2), reader('ريان', 50, 3, true)];
  expect(chaseLabel([sara, noura, me])).toBe('نورة قدّامك بـ4 نقاط');
  expect(chaseLabel([{ ...me, points: 99 }, sara])).toBe('أنت في الصدارة');
  expect(chaseLabel([{ ...me, points: 90 }, sara])).toBe('متعادلين في الصدارة');
  expect(chaseLabel([{ ...noura, name: '' }, me])).toBe('قارئ قدّامك بـ4 نقاط');
  expect(chaseLabel([me])).toBe('');
});

it('keeps you in a shortened ranking', () => {
  const list = [reader('a', 9, 1), reader('b', 8, 2), reader('c', 7, 3), reader('me', 1, 4, true)];
  expect(shortRanking(list, 2).map((s) => s.name)).toEqual(['a', 'b', 'me']);
});

it('says how long ago and how long is left', () => {
  const now = new Date(2026, 11, 25, 12, 0);
  const ago = (...d: [number, number, number, number, number]) => agoLabel(new Date(...d).toISOString(), now);
  expect(ago(2026, 11, 25, 12, 0)).toBe('الآن');
  expect(ago(2026, 11, 25, 11, 55)).toBe('قبل 5 دقايق');
  expect(ago(2026, 11, 25, 9, 0)).toBe('قبل 3 ساعات');
  expect(ago(2026, 11, 24, 23, 0)).toBe('أمس');
  expect(ago(2026, 11, 20, 9, 0)).toBe('20 ديسمبر');
  expect(endsLabel('2026-12-25', '2026-12-25')).toBe('آخر يوم');
  expect(endsLabel('2027-01-03', '2026-12-25')).toBe('باقي 9 أيام');
});

it('points at the next station and the pages left to it', () => {
  const station = (page: number, unlocked: boolean): Station => ({ id: `s${page}`, page, title: '', question: null, unlocked, reached: null, replies: null });
  const list = [station(30, true), station(90, false), station(60, false)];
  expect(nextStation(list, 34)).toEqual({ id: 's60', left: 26 });
  // Reached, but the list is from before that.
  expect(nextStation(list, 60)).toBeNull();
  expect(nextStation(list, undefined)).toBeNull();
  expect(nextStation([station(30, true)], 34)).toBeNull();
});
