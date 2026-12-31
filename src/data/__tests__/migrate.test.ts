import { coverFor } from '../catalog';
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
    expect(out.books.atomic).toMatchObject(v1.books.atomic);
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

describe('migrateStore v3 → v4', () => {
  const active = { bookId: 'atomic', startedAt: 5, pausedAt: null, pausedMs: 0 };

  it('gives a session in progress the goal it was started with', () => {
    expect(migrateStore({ profile: { sessionMinutes: 30 }, active }, 3).active).toEqual({ ...active, goalMinutes: 30 });
  });

  it('leaves a reader with no open session alone', () => {
    expect(migrateStore({ profile: { sessionMinutes: 30 }, active: null }, 3)).toEqual({ profile: { sessionMinutes: 30, goalYear: null }, active: null });
  });
});

describe('migrateStore v4 → v5', () => {
  it('marks the goal as not chosen for any year, and keeps its number', () => {
    expect(migrateStore({ profile: { name: 'ريان', yearGoal: 12 } }, 4)).toEqual({ profile: { name: 'ريان', yearGoal: 12, goalYear: null } });
  });
});

describe('migrateStore v2 → v3', () => {
  const v2 = {
    books: {
      atomic: { id: 'atomic', title: 'العادات الذرية', author: 'جيمس كلير', pages: 300, cover: '#E3D5B8', ink: '#2A1F10' },
      'u-1': { id: 'u-1', title: 'كتابي', author: '', pages: 90, isbn: '978', cover: '#B8613A', ink: '#FFF4E6' },
    },
    sessions: [{ id: 's1', createdAt: 5 }],
    shelf: { atomic: { bookId: 'atomic', page: 50, updatedAt: 7 } },
    profile: { name: 'ريان', updatedAt: 9 },
  };
  const out = migrateStore(structuredClone(v2), 2);

  it('gives each book its new cover', () => {
    expect([out.books.atomic.cover, out.books.atomic.ink]).toEqual(['#A9D3F5', '#0B1D4D']);
    expect([out.books['u-1'].cover, out.books['u-1'].ink]).toEqual(coverFor('كتابي'));
  });

  it('changes nothing else', () => {
    expect(out.books.atomic.pages).toBe(300);
    expect(out.books['u-1'].isbn).toBe('978');
    expect({ ...out, books: null }).toEqual({ ...v2, books: null, profile: { ...v2.profile, goalYear: null } });
  });
});
