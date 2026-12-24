# AGENTS.md — apps/mobile (`movie_reservation_mobile`)

Guidance for coding agents working in the mobile app. Workspace commands and layout: [root AGENTS.md](../../AGENTS.md). App setup and env notes: [README.md](README.md).

Expo SDK 58 + React Native + Expo Router (TypeScript, strict) mobile client for the Movie Reservation System. UI uses React Native Reusables on Uniwind (Tailwind CSS v4, no `tailwind.config.js`). Entry point: `expo-router/entry` → `src/app/_layout.tsx`.

## Commands

Package manager: **pnpm** (single workspace lockfile at repository root). Run from repository root with `--filter movie_reservation_mobile`, or from `apps/mobile` directly.

```bash
pnpm install                                          # from repository root
pnpm --filter movie_reservation_mobile start          # Expo dev server (alias: dev)
pnpm --filter movie_reservation_mobile android
pnpm --filter movie_reservation_mobile ios
pnpm --filter movie_reservation_mobile build          # expo export -> dist/
pnpm --filter movie_reservation_mobile lint           # expo lint
pnpm --filter movie_reservation_mobile lint:fix       # expo lint --fix
pnpm --filter movie_reservation_mobile format         # prettier
pnpm --filter movie_reservation_mobile typecheck      # tsc --noEmit
pnpm --filter movie_reservation_mobile ui:add button  # add Reusables component(s)
pnpm --filter movie_reservation_mobile ui:doctor      # verify Reusables setup
```

## Formatting & linting

- Prettier: single quotes, trailing commas everywhere, `printWidth: 100`, `prettier-plugin-tailwindcss` (`.prettierrc`). ESLint uses `eslint-config-expo/flat` plus `eslint-plugin-prettier/recommended`; run `lint:fix` or `format` after edits.
- TypeScript: strict, path aliases `@/*` → `src/*` and `@/assets/*` → `assets/*`.
- No per-app lockfile; add dependencies with pnpm and keep compatible versions via `pnpm exec expo install <pkg>` from `apps/mobile`.

## Architecture

```text
apps/mobile/
  app.json                          Expo config; typedRoutes enabled; plugins expo-router + expo-splash-screen
  components.json                   React Native Reusables config (aliases → src/components/ui etc.)
  metro.config.js                   Expo Metro + withUniwindConfig (cssEntryFile: ./src/global.css)
  uniwind-types.d.ts                Generated Uniwind theme typings (include in tsconfig)
  eslint.config.js                  Flat ESLint config (expo + prettier)
  assets/images/                    Icons, splash image, favicon
  src/
    global.css                      Tailwind v4 + Uniwind entry; light/dark CSS variables
    app/                            Expo Router routes (file-based)
      _layout.tsx                   AuthProvider + root Stack + Stack.Protected guards + theme/StatusBar/PortalHost
      sign-in.tsx                   Sign-in route → components/auth/sign-in-screen
      sign-up.tsx                   Sign-up route → components/auth/sign-up-screen
      +not-found.tsx                404 screen
      (app)/
        _layout.tsx                 Authenticated Stack (anchor: (tabs))
        (tabs)/
          _layout.tsx               Bottom Tabs with lucide icons; header hidden
          index.tsx                 Home: hero, foundation checklist, API connection card
          movies.tsx                Movies placeholder
          tickets.tsx               Tickets placeholder
          profile.tsx               Profile: appearance theme switcher, signed-in email, sign out
    components/
      screen.tsx                    Safe-area + ScrollView/View shell, max width 720
      feature-placeholder.tsx       Empty-state/placeholder layout used by stub tabs
      auth/                         Auth screens, form shell/fields/errors, validation
      ui/                           React Native Reusables components:
        button.tsx                  Pressable + cva variants (default/destructive/outline/secondary/ghost/link)
        text.tsx                    Text variants + TextClassContext
        card.tsx                    Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter
        badge.tsx                   Badge variants
        icon.tsx                    Lucide icon wrapper with Uniwind className color/size
        input.tsx                   TextInput styled with Uniwind
    config/env.ts                   EXPO_PUBLIC_API_URL + platform fallback (Android 10.0.2.2, else localhost)
    hooks/use-auth.ts               Auth context hook
    providers/                      AuthProvider + AuthContext (session hydrate/login/register/logout)
    lib/theme.ts                    React Navigation light/dark colors (mirrors src/global.css palette)
    lib/theme-preference.ts         Persisted light/dark/system theme preference + Uniwind theme application
    lib/utils.ts                    cn() helper (clsx + tailwind-merge)
    api/client.ts                   Axios apiClient, toApiError, ApiError, unauthorized handler
    api/auth.api.ts                 POST /auth/login and POST /auth/register calls
    api/storage.ts                  tokenStorage (SecureStore on native, localStorage on web) with cached token
    api/constants.ts                API_URL, SecureStore token keys
    api/index.ts                    Public exports
    types/auth.ts                   AuthUser type
    types/css.d.ts                  CSS side-effect import declaration
    types/env.d.ts                  ProcessEnv typing for EXPO_PUBLIC_*
```

## Conventions & guidelines for agents

- **UI stack:** Use React Native Reusables components (`@/components/ui/*`) and Uniwind `className` Tailwind utilities for all UI work. Do not add NativeWind (`cssInterop`, `remapProps`, `tailwind.config.js`) or reintroduce custom StyleSheet primitives.
- **Theme tokens:** Define/extend colors as CSS variables in `src/global.css` under both `@variant light` and `@variant dark` (all themes must define the same variable set). Use semantic classes (`bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-card`, `bg-primary`, `text-primary-foreground`). Keep `src/lib/theme.ts` colors in sync for React Navigation. Uniwind follows the device color scheme automatically; the profile screen uses `Uniwind.setTheme` via `src/lib/theme-preference.ts` to switch between light, dark, and system and persist the choice.
- **No dynamic class names:** Tailwind scans at build time. Never interpolate classes like `bg-${color}-500`; use literal strings, maps, or ternaries.
- **Adding Reusables components:** Run `pnpm --filter movie_reservation_mobile ui:add <component>` or copy the registry source from `https://reactnativereusables.com/r/uniwind/<name>.json` and fix imports to `@/components/ui/*` and `@/lib/utils`. Add required `@rn-primitives/*` deps with pnpm.
- **Icons:** Use `lucide-react-native` via `<Icon as={SomeIcon} />`. Do not install `@expo/vector-icons`.
- **Global CSS import:** `src/app/_layout.tsx` imports `../global.css`; do not move that import out of the root layout (hot reload breaks).
- **Safe area:** `Screen` handles top/left/right safe area insets and scrolling; keep screens inside it. Tab headers are hidden; each screen renders its own title.
- **API base URL** includes `/api/v1` (for example `http://localhost:3000/api/v1`). Pass paths without the prefix to `apiClient` (`apiClient.get('/movies')`); `env.apiUrl` strips trailing slashes.
- **HTTP client:** Use `apiClient` from `@/api`: Axios instance with a 15s timeout, `Accept: application/json`, and a request interceptor that attaches `Authorization: Bearer <token>` from `tokenStorage` (SecureStore on native, `localStorage` on web). A 401 on a non-auth route clears the stored session and notifies `AuthProvider` via `setUnauthorizedHandler`. Use `toApiError(error)` to normalize failures to `{ message, statusCode, code? }`; Nest validation messages (string or string[]) are extracted into `message`. Login responses only include `access_token` (no refresh token), so persist it with `await tokenStorage.setSession(accessToken, email)`; clear with `await tokenStorage.clear()` on logout. Leave `Content-Type` unset for `FormData` uploads so Axios adds the multipart boundary.
- **Auth flow:** `AuthProvider` hydrates the stored session, exposes `login`/`register`/`logout`, and guards `(app)` vs `sign-in`/`sign-up` with `Stack.Protected`. Registration calls `POST /auth/register` then attempts login; if auto-login fails, the user is sent to sign-in with the email prefilled.
- Do not put secrets in `EXPO_PUBLIC_*` variables; they are embedded in the client bundle. Only public config (API URL) belongs there.
- Routes in `src/app/` stay thin. Put feature code under `src/components/<feature>/` and shared UI in `src/components/`; global session providers live in `src/providers/` and hooks in `src/hooks/`.
- API domain names follow the backend quirks: `discription`, `reservat`, `reservs`, order status `successed`. Do not "fix" them on the client.
- Backend contract reference: [apps/api/AGENTS.md](../api/AGENTS.md) and module workflow docs under `apps/api/src/modules/`.
- Native folders (`ios/`, `android/`) are generated and gitignored. `pnpm build` only exports JS bundles; use EAS/prebuild for native binaries. Update placeholder bundle identifiers in `app.json` before store builds.
- Do not add app-level lockfiles or copy `apps/api/.env`.
