# TypeORM Migrations

TypeORM CLI configuration lives in `data-source.ts` (loads `apps/api/.env` via `dotenv`, builds options from `ConfigEnv` / `data-source-options.ts`). Entities are explicitly listed in `entities.ts`; migrations live in `migrations/`; migration history is stored in the `migrations` table.

Application startup never runs migrations (`synchronize: false`, `migrationsRun: false`). Run migrations explicitly before starting the API.

## Prerequisites

- PostgreSQL reachable via `DB_*` in `apps/api/.env`.
- Dependencies installed with `pnpm install` from the repository root.
- Commands below run through `pnpm --filter movie_reservation_api` from the repository root (or directly from `apps/api`).

## Commands

```bash
# Apply pending migrations (ts-node, source)
pnpm --filter movie_reservation_api migration:run

# Apply pending migrations (compiled build)
pnpm --filter movie_reservation_api build
pnpm --filter movie_reservation_api migration:run:prod

# Revert the last applied migration
pnpm --filter movie_reservation_api migration:revert

# Show applied/pending migrations
pnpm --filter movie_reservation_api migration:show

# Generate a migration by diffing entities against the current DB
pnpm --filter movie_reservation_api migration:generate src/database/migrations/AddSomething

# Create an empty migration file to write manually
pnpm --filter movie_reservation_api migration:create src/database/migrations/AddSomething
```

After generating, rename `Generated` / timestamp class names if desired, review both `up` and `down`, and never edit a migration that has already been applied.

## Fresh Database

```bash
pnpm --filter movie_reservation_api migration:run
```

The initial migration (`1797975195528-InitialSchema.ts`) creates the extension `uuid-ossp`, all entity tables, and the unique `user.email` index.

## Existing Database

The app previously used `synchronize: true`. The initial migration uses plain `CREATE TABLE` statements and cannot be applied on top of tables that already exist. Back up first, then either:

- recreate the database and run `migration:run`, or
- baseline the applied migration manually after verifying schema parity (`INSERT` its name into the `migrations` table).

Do not point `migration:generate` at a database whose schema differs unintentionally; review generated SQL before running it.

## Seeding

Run migrations first, then seed the full demo dataset (12 genres, 28 movies, 7 users, and 25 orders covering `pending`, `successed`, `failed`, and `canceled`; successful orders also create reservats and update `movie.reservs`):

```bash
# Seed source (idempotent: categories updated by slug; existing movies/users/orders skipped)
pnpm --filter movie_reservation_api seed

# Seed compiled build
pnpm --filter movie_reservation_api build
pnpm --filter movie_reservation_api seed:prod
```

Seed data lives in `src/database/seeds/seed-data.ts`; the runner is `src/database/seeds/seed.ts`. All seeded accounts use password `Demo@12345` (the seeded admin is `admin@example.com` unless `ADMIN_NAME`/`ADMIN_EMAIL`/`ADMIN_PASSWORD` override it). Showtimes are scheduled relative to the seed run (upcoming dates, 18:00 and 21:00) so orders remain bookable. Posters use public TMDB image URLs and synthetic `cloudId` keys; replace them through the admin poster upload endpoint if you need R2-hosted assets. Seeded orders intentionally leave `paymentId` empty because no real Stripe PaymentIntents exist.
