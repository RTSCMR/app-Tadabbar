import { useStore } from '../store';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const MIN = 60_000;
const read = () => { const a = useStore.getState().active!; return ((a.pausedAt ?? Date.now()) - a.startedAt - a.pausedMs) / MIN; };

describe('a session in progress', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 26, 12) });
    useStore.getState().reset();
    useStore.getState().completeOnboarding(['atomic', 'shams'], 5, 20);
    useStore.getState().startSession('atomic');
  });
  afterEach(() => jest.useRealTimers());

  it('does not count the time away, however often it is paused or resumed', () => {
    const s = useStore.getState();
    jest.advanceTimersByTime(10 * MIN);
    s.pauseSession();
    jest.advanceTimersByTime(30 * MIN);
    s.pauseSession();
    s.resumeSession();
    s.resumeSession();
    jest.advanceTimersByTime(2 * MIN);
    expect(read()).toBe(12);
  });

  it('has its own goal, and leaves the usual one alone', () => {
    useStore.getState().setSessionGoal(35);
    expect(useStore.getState().active?.goalMinutes).toBe(35);
    expect(useStore.getState().profile.sessionMinutes).toBe(20);
  });

  it('stays open when another reading is logged by hand', () => {
    const log = { minutes: 20, toPage: 10, notes: [] };
    useStore.getState().logSession({ ...log, bookId: 'shams', timed: false });
    expect(useStore.getState().active?.bookId).toBe('atomic');
    useStore.getState().logSession({ ...log, bookId: 'atomic', timed: true });
    expect(useStore.getState().active).toBeNull();
  });
});
