# Movie Reservation System

pnpm + Turborepo workspace for the Movie Reservation System.

## Workspace layout

| Path | Package | Description |
| --- | --- | --- |
| [apps/api](apps/api/README.md) | `movie_reservation_api` | NestJS REST API (PostgreSQL/TypeORM, Stripe, Cloudflare R2, email, scheduling) |
| `packages/` | — | Reserved for shared packages |

Agent guidance: [AGENTS.md](AGENTS.md) (workspace) and [apps/api/AGENTS.md](apps/api/AGENTS.md) (API details).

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
```

See [apps/api/README.md](apps/api/README.md) for features, environment variables and API-specific setup.
