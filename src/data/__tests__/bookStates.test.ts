import { useStore } from '../store';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const s = () => useStore.getState();
const add = (id: string, when?: 'now' | 'plan' | 'later') => s().addBook({ id, title: id, author: '', pages: 100 }, 100, when, 2027);

describe('when a book will be read', () => {
  beforeEach(() => { s().reset(); s().completeOnboarding(['atomic'], 5, 20); });

  it('adds a book to the plan or for later without opening it', () => {
    add('p', 'plan');
    add('l', 'later');
    expect(s().shelf.p).toMatchObject({ status: 'paused', page: 0, planYear: 2027 });
    expect(s().shelf.l).toMatchObject({ status: 'paused', page: 0 });
    expect(s().shelf.l.planYear).toBeUndefined();
    expect(s().currentBookId).toBe('atomic');
    add('n');
    expect([s().shelf.n.status, s().currentBookId]).toEqual(['reading', 'n']);
  });

  it('starts a planned book, which stays in the plan', () => {
    add('p', 'plan');
    s().setWhen('p', 'now', 2027);
    expect(s().shelf.p).toMatchObject({ status: 'reading', planYear: 2027 });
    expect(s().currentBookId).toBe('p');
  });

  it('puts back a book that was not begun, and opens the next one', () => {
    add('n');
    s().setWhen('n', 'later', 2027);
    expect([s().shelf.n.status, s().currentBookId]).toEqual(['paused', 'atomic']);
  });

  it('never touches the page of a book put down halfway', () => {
    s().logSession({ bookId: 'atomic', minutes: 20, toPage: 30, timed: false, notes: [] });
    s().pauseBook('atomic');
    s().setWhen('atomic', 'plan', 2027);
    expect(s().shelf.atomic).toMatchObject({ status: 'paused', page: 30, planYear: 2027 });
    s().setWhen('atomic', 'later', 2027);
    expect(s().shelf.atomic).toMatchObject({ status: 'paused', page: 30 });
  });
});
