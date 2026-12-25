# تدبّر

> كمّل كتابك، ولو انقطعت.

A reading companion app (iOS and Android) that is forgiving when you miss days and works for reading with friends. Built with **Expo (React Native) + TypeScript + Expo Router**. The backend is Supabase, see [supabase/README.md](supabase/README.md).

## Run it

```bash
npm install
npx expo start        # then scan the QR code with Expo Go
npx expo start --web  # in the browser
```

## Checks

```bash
npm run check     # types, lint and tests
npm run test:db   # database access rules, on a local Postgres
```

GitHub runs both on every pull request (`.github/workflows/checks.yml`).

## Structure

| Path | Contents |
|---|---|
| `src/app/` | Screens (Expo Router): `(onboarding)`, `(tabs)` (today, challenges, library, me), `session`, `log`, `reward`, `book/[id]`, `add-book`, `finish/[id]` |
| `src/components/` | Design components: `PrimaryButton` (the button with the bookmark ribbon), `BookCover`, `Progress`, `Card`, `Stepper`, `Dialog`… |
| `src/theme/` | Colors for night (default) and day, the fonts (Alexandria for headings and numbers, IBM Plex Sans Arabic for text) |
| `src/domain/` | Pure logic with tests: streak (protection days, getting a broken streak back), points, session checks, Arabic search normalization, stats |
| `src/data/` | Local store (Zustand + AsyncStorage), starter catalog, book search (Google Books) |

## Rules from the design

- **Streak:** reading from any book counts for the day. Two protection days per week (the week starts Saturday) are spent automatically. After a break, reading 3 days in a row brings the old streak back (within 30 days).
- **Returner boost:** after 7 days or more away, pages count ×1.5 for the next 3 sessions.
- **Plausible limit:** at most 2 pages per minute + 5 count toward points. The rest are saved but not counted.
- **Points in a circle:** a page is 1 point, and a faida or a reply is 5.

## Plan

- [x] 1. Foundation: Expo, theme, font, RTL, components, tabs
- [x] 2. Pure logic + tests
- [x] 3a. Supabase: books, circles, stations, membership, RLS
- [x] 3b. Sign-in by email code, data sync, account deletion, joining circles
- [x] 3c. Sign in with Apple, own SMTP, release 1.1 prepared (steps left: `store/app-store.md`)
- [ ] 3d. Page photos in the account
- [x] 4. Onboarding and library (search, barcode, manual add, pause, finish)
- [x] 5. Today and session (timer, logging, faidas, photos, results screen)
- [x] 6. Me: stats, goal, privacy, appearance
- [x] 7a. Social: the circle's ranking, discussion stations, report and block
- [ ] 7b. Social: friends, faida exchange
- [ ] 8. Notifications, share card, year-in-review
- [ ] 9. Polish and EAS Build
