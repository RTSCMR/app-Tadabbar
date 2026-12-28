This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npm run check               # typecheck, lint and tests
npm run test:db             # database access rules, after any change in supabase/
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run `npm run check` before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Tadabbar's own rules

The app is live in the App Store, so its data and its updates reach real readers. Some of these are adapted from [react-agent-stack](https://github.com/AlshehriAli0/react-agent-stack) (MIT).

### Saved reading

- What `src/data/store.ts` saves is a storage format: old versions of it are on readers' phones. When a saved field changes type or meaning, or is renamed, bump `STORE_VERSION`, add a step in `src/data/migrate.ts`, and add a test for it.
- A new top-level field gets its default from `initial()`. A new field inside `profile`, a book or a session does not, so it needs a migration step too.
- Never rename the `tadabbar` storage key. The app would open empty.
- Database changes must keep working for app versions already on phones. Add columns and functions, and do not remove or rename what an older version calls.

### Shipping

- `runtimeVersion` follows `version` in `app.json`. `eas update` can carry JavaScript, text and images only. A new native package, a permission or a plugin change needs a new `version` and a store build. Without the new `version`, an update can crash phones that lack the native code.
- Submitting to Apple, `eas update --channel production` and database migrations on the live project each need the owner's yes.

### React

- An effect is for something outside React: a timer, a subscription, a request. Compute what you can during render, and answer a tap in its handler.
- An answer can arrive after the reader has moved on. Every request in an effect needs a cleanup that drops the late answer; `src/hooks/useBookSearch.ts` shows how.
- Store what is true and derive the rest. Keep an id in state, not a copy of the object.
- Read the narrowest value from the store: `useStore((s) => s.profile.sessionMinutes)`, not the whole store.
- The React Compiler is on, so do not add `memo`, `useMemo` or `useCallback` for speed alone.
- Measure before fixing something slow.
- A lint rule is turned off on one line only, with the reason beside it.

### Look and language

- Colors, corners and fonts come from `src/theme`, and parts from `src/components`. Look there before making a new one.
- The app is right to left. Use `start` and `end`, not `left` and `right`, for anything that should follow the reading direction.
- Text is in the app's Saudi Arabic voice. Every icon-only button has an `accessibilityLabel`.
