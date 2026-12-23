# AGENTS.md — Movie Reservation System workspace

pnpm + Turborepo workspace. Use this guide for cross-app work; for API changes follow [apps/api/AGENTS.md](apps/api/AGENTS.md).

| Path | Package | Responsibility | Port |
| --- | --- | --- | --- |
| [apps/api](apps/api/AGENTS.md) | `movie_reservation_api` | NestJS REST API (PostgreSQL/TypeORM, Stripe, Cloudflare R2, email, scheduling) | 3000 |
| [apps/mobile](apps/mobile/AGENTS.md) | `movie_reservation_mobile` | Expo SDK 58 + React Native + Expo Router mobile app (React Native Reusables + Uniwind) | Expo Metro |

## Workspace commands

Install from the repository root with `pnpm install` (single `pnpm-lock.yaml`; do not create per-app lockfiles). Run one app with its package name, e.g.:

```bash
pnpm --filter movie_reservation_api start:dev
pnpm --filter movie_reservation_api test
pnpm --filter movie_reservation_api test:e2e
pnpm --filter movie_reservation_api build
pnpm --filter movie_reservation_api lint
pnpm --filter movie_reservation_api typecheck
pnpm --filter movie_reservation_api migration:run
pnpm --filter movie_reservation_api seed
pnpm --filter movie_reservation_api stripe
pnpm --filter movie_reservation_mobile start
pnpm --filter movie_reservation_mobile typecheck
pnpm --filter movie_reservation_mobile lint
```

Root tasks (`pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm start`, `pnpm clean`) run through [Turborepo](turbo.json). `lint` uses `--fix`, so it can edit files.

## Layout

- `apps/api/` — NestJS application (`src/`, `test/`, configs, `.env`, `README.md`).
- `apps/mobile/` — Expo Router mobile app with React Native Reusables + Uniwind UI, typed API client, and `.env` config (`src/`, `README.md`, `AGENTS.md`).
- `apps/api/src/modules/<module>/` — feature module code plus `<module>.workflow.md` endpoint/flow documentation (mermaid diagrams); keep these docs in sync when changing routes or flows.
- `packages/` — reserved for shared packages.
- `postman/` — API Postman collection + local environment.

Each app keeps its own `.gitignore`, `.prettierrc`, `tsconfig*.json`, and `nest-cli.json`. Do not copy another app's `.env`. Database migrations/seeding and module internals are documented in [apps/api/AGENTS.md](apps/api/AGENTS.md) and `apps/api/src/database/MIGRATIONS.md`.
