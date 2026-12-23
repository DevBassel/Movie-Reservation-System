# Movie Reservation System

pnpm + Turborepo workspace for the Movie Reservation System.

## Workspace layout

| Path | Package | Description |
| --- | --- | --- |
| [apps/api](apps/api/README.md) | `movie_reservation_api` | NestJS REST API (PostgreSQL/TypeORM, Stripe, Cloudflare R2, email, scheduling) |
| [apps/mobile](apps/mobile/README.md) | `movie_reservation_mobile` | Expo SDK 58 + React Native + Expo Router mobile app (React Native Reusables + Uniwind) |
| `packages/` | — | Reserved for shared packages |

Agent guidance: [AGENTS.md](AGENTS.md) (workspace), [apps/api/AGENTS.md](apps/api/AGENTS.md) (API details), and [apps/mobile/AGENTS.md](apps/mobile/AGENTS.md) (mobile details).

## Commands

Install from the repository root (single `pnpm-lock.yaml`; do not add per-app lockfiles):

```bash
pnpm install
pnpm dev            # turbo run dev (all apps)
pnpm build          # turbo run build
pnpm lint           # turbo run lint
pnpm typecheck      # turbo run typecheck
pnpm test           # turbo run test
```

Or run API tasks directly:

```bash
pnpm --filter movie_reservation_api start:dev
pnpm --filter movie_reservation_api test
pnpm --filter movie_reservation_api test:e2e
pnpm --filter movie_reservation_api stripe
pnpm --filter movie_reservation_mobile start
```

See [apps/api/README.md](apps/api/README.md) for features, environment variables and API-specific setup. See [apps/mobile/README.md](apps/mobile/README.md) for the mobile app, Reusables UI setup, and `EXPO_PUBLIC_API_URL`.
