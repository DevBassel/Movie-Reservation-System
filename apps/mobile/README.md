# Movie Reservation Mobile (`movie_reservation_mobile`)

Expo SDK 58 + React Native + Expo Router mobile client for the Movie Reservation System, with UI built from React Native Reusables components on Uniwind + Tailwind CSS v4.

## Quick start

Install from the repository root (single `pnpm-lock.yaml`; do not add an app lockfile):

```bash
pnpm install
cp apps/mobile/.env.example apps/mobile/.env   # then set EXPO_PUBLIC_API_URL
pnpm --filter movie_reservation_mobile start
```

Then open the project in Expo Go, an Android emulator, or an iOS simulator.

## Scripts

| Command                                                     | Description                                   |
| ----------------------------------------------------------- | --------------------------------------------- |
| `pnpm --filter movie_reservation_mobile start`              | Start the Expo dev server                     |
| `pnpm --filter movie_reservation_mobile dev`                | Alias for `start` (used by root `pnpm dev`)   |
| `pnpm --filter movie_reservation_mobile android`            | Open on a connected Android device/emulator   |
| `pnpm --filter movie_reservation_mobile ios`                | Open on an iOS simulator (macOS only)         |
| `pnpm --filter movie_reservation_mobile build`              | Export production JS bundles to `dist/`       |
| `pnpm --filter movie_reservation_mobile lint`               | Run ESLint + Prettier checks                  |
| `pnpm --filter movie_reservation_mobile lint:fix`           | Auto-fix lint and formatting issues           |
| `pnpm --filter movie_reservation_mobile format`             | Run Prettier on `src/` and root config/docs   |
| `pnpm --filter movie_reservation_mobile typecheck`          | Run `tsc --noEmit`                            |
| `pnpm --filter movie_reservation_mobile ui:add <component>` | Add React Native Reusables components via CLI |
| `pnpm --filter movie_reservation_mobile ui:doctor`          | Check Reusables setup                         |

`build` exports JS bundles, not native binaries. Use EAS Build or `expo prebuild` for store builds. The `ios` and `android` native folders are generated and gitignored. `build` may also include web assets from the template config; the mobile app targets iOS and Android.

## Environment

Copy `.env.example` to `.env` and set:

| Variable              | Purpose                                                                                      |
| --------------------- | -------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL` | Base URL of the NestJS API, including `/api/v1` (for example `http://localhost:3000/api/v1`) |

Local host notes:

- iOS simulator: `http://localhost:3000/api/v1`
- Android emulator: `http://10.0.2.2:3000/api/v1`
- Physical device: `http://<your-computer-lan-ip>:3000/api/v1` (the API must also listen on a LAN-reachable host, e.g. `HOST=0.0.0.0`)

If `EXPO_PUBLIC_API_URL` is unset, the app falls back to `10.0.2.2` on Android and `localhost` elsewhere. `EXPO_PUBLIC_*` values are embedded in the client bundle; never put secrets in them.

## Project layout

```text
apps/mobile/
  app.json                        Expo config (name, scheme, icons, plugins, typed routes)
  components.json                 React Native Reusables/shadcn component config
  metro.config.js                 Expo Metro config wrapped with withUniwindConfig
  uniwind-types.d.ts              Generated Uniwind theme typings
  assets/images/                  App icon, adaptive icons, splash, favicon
  src/
    global.css                    Tailwind v4 + Uniwind entry and light/dark theme variables
    app/                          Expo Router routes (file-based)
      _layout.tsx                 AuthProvider + root Stack, Stack.Protected guards, theme, StatusBar, PortalHost
      sign-in.tsx                 Sign-in route
      sign-up.tsx                 Sign-up route
      +not-found.tsx              404 route
      (app)/
        _layout.tsx               Authenticated Stack (anchor: (tabs))
        (tabs)/
          _layout.tsx             Bottom tabs: Home, Movies, Tickets, Profile
          index.tsx               Home
          movies.tsx              Movies placeholder
          tickets.tsx             Tickets placeholder
          profile.tsx             Profile with appearance theme switcher, signed-in email + sign out
    components/
      screen.tsx                  Safe-area layout shell (ScrollView/View, max width 720)
      feature-placeholder.tsx     Empty-state/placeholder layout used by stub tabs
      auth/                       Sign-in/sign-up screens, form shell/fields/errors, validation
      ui/                         React Native Reusables components (Button, Text, Card, Badge, Icon, Input)
    config/env.ts                 Typed public environment config
    hooks/use-auth.ts             Auth context hook
    providers/                    AuthProvider + AuthContext
    lib/theme.ts                  React Navigation theme colors synced with global.css
    lib/theme-preference.ts       Persisted light/dark/system theme preference applied through Uniwind
    lib/utils.ts                  cn() helper (clsx + tailwind-merge)
    api/                          Axios client, auth API, token storage, API constants and error helpers
    types/                        Auth types, CSS side-effect import typing, EXPO_PUBLIC_* env typings
```

## UI conventions

- Use React Native Reusables components from `@/components/ui/*` (`Button`, `Text`, `Card*`, `Badge`, `Icon`, `Input`) and Uniwind `className` styling. Add more components with `pnpm --filter movie_reservation_mobile ui:add <component>`.
- Theme colors live in `src/global.css` as CSS variables (`--color-background`, `--color-primary`, etc.) and switch automatically between light and dark via Uniwind. `src/lib/theme.ts` mirrors the palette for React Navigation chrome. The profile screen provides a Light / Dark / System theme switch, persisted through `src/lib/theme-preference.ts` and applied with `Uniwind.setTheme`.
- Use themed classes (`bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-card`, `bg-primary`, `text-primary-foreground`) instead of hard-coded palette values in screens.
- Use `@/components/screen` to keep top safe-area padding, scrolling, and max-width layout consistent. Tab headers are hidden; each screen renders its own title.
- Prefer `lucide-react-native` icons through `Icon` from `@/components/ui/icon`. No `@expo/vector-icons` dependency is needed.

## API conventions

- Call the API through `apiClient` from `src/api`; keep `EXPO_PUBLIC_API_URL` pointed at `/api/v1` and pass paths without that prefix (for example `apiClient.get('/movies')`).
- After login, persist the token with `await tokenStorage.setSession(access_token, email)`; the request interceptor sends `Authorization: Bearer <token>` on subsequent requests. Clear it with `await tokenStorage.clear()` on logout. Use `toApiError(error)` to normalize failures for UI.
- The API returns only `access_token` (no refresh token), so the mobile client clears the stored session when a protected request returns `401`. `AuthProvider` exposes `login`, `register`, and `logout` via `useAuth`; route access is guarded with `Stack.Protected` in `src/app/_layout.tsx`.
- Keep route files in `src/app/` thin. Add feature UI under `src/components/<feature>/` (for example `src/components/auth/`), providers under `src/providers/`, and hooks under `src/hooks/`.
- `EXPO_PUBLIC_API_URL` is public client config. Secrets belong on the API server only.
- The bundle identifiers in `app.json` (`com.moviereservation.mobile`) are placeholders; update them before the first store build.

API reference: [apps/api/README.md](../api/README.md). Workspace guidance: [AGENTS.md](../../AGENTS.md).
