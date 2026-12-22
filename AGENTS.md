# AGENTS.md — Movie Reservation System workspace

pnpm + Turborepo workspace. Use this guide for cross-app work; for API changes follow [apps/api/AGENTS.md](apps/api/AGENTS.md).

| Path | Package | Responsibility | Port |
| --- | --- | --- | --- |
| [apps/api](apps/api/AGENTS.md) | `movie_reservation_api` | NestJS REST API (PostgreSQL/TypeORM, Stripe, Cloudflare R2, email, scheduling) | 3000 |

## Workspace commands

Install from the repository root with `pnpm install` (single `pnpm-lock.yaml`; do not create per-app lockfiles). Run one app with its package name, e.g.:

```bash
pnpm --filter movie_reservation_api start:dev
pnpm --filter movie_reservation_api test
pnpm --filter movie_reservation_api build
pnpm --filter movie_reservation_api lint
pnpm --filter movie_reservation_api typecheck
```

Root tasks (`pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`) run through [Turborepo](turbo.json). `lint` uses `--fix`, so it can edit files.

## Layout

- `apps/api/` — NestJS application (`src/`, `test/`, configs, `.env`).
- `packages/` — reserved for shared packages.

Each app keeps its own `.gitignore`, `.prettierrc`, `tsconfig*.json`, and `nest-cli.json`. Do not copy another app's `.env`.
