import { migrateStore, STORE_VERSION } from '../migrate';

const v1 = {
  profile: { name: 'ريان', onboarded: true, joinedAt: '2026-12-01' },
  books: { atomic: { id: 'atomic', title: 'العادات الذرية', pages: 320 } },
  shelf: {
    atomic: { bookId: 'atomic', status: 'reading', page: 50, pages: 320, startedAt: '2026-12-01' },
    shams: { bookId: 'shams', status: 'paused', page: 12, pages: 112, startedAt: '2026-12-02', pausedAt: '2026-12-05' },
  },
  sessions: [
    { id: 's1', bookId: 'atomic', day: '2026-12-01', fromPage: 0, toPage: 20 },
    { id: 's2', bookId: 'atomic', day: '2026-12-03', fromPage: 20, toPage: 50 },
  ],
  faidas: [{ id: 'f1', bookId: 'atomic', page: 30, text: 'فكرة', createdAt: 1 }],
};

describe('migrateStore v1 → v2', () => {
  const out = migrateStore(structuredClone(v1), 1);

  it('keeps every page, session and note', () => {
    expect(out.shelf.atomic.page).toBe(50);
    expect(out.shelf.shams.page).toBe(12);
    expect(out.sessions.map((x: any) => x.id)).toEqual(['s1', 's2']);
    expect(out.faidas).toEqual(v1.faidas);
    expect(out.books).toEqual(v1.books);
    expect(out.profile.name).toBe('ريان');
  });

  it('dates sessions on the day they were read', () => {
    const d = new Date(out.sessions[1].createdAt);
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate()]).toEqual([2026, 12, 3]);
  });

  it('marks each book as last changed at its latest activity', () => {
    expect(out.shelf.atomic.updatedAt).toBe(out.sessions[1].createdAt);
    const p = new Date(out.shelf.shams.updatedAt);
    expect(p.getDate()).toBe(5);
    expect(typeof out.profile.updatedAt).toBe('number');
  });

  it('leaves current data alone and survives empty storage', () => {
    expect(migrateStore(structuredClone(out), STORE_VERSION)).toEqual(out);
    expect(migrateStore(undefined, 1)).toEqual({ sessions: [], shelf: {} });
  });
});
