## [Movie Reservation System (nestjs)](https://roadmap.sh/projects/movie-reservation-system)

#### Build a system that allows users to reserve movie tickets.

# Tech Stack

- Nodejs
- TypeScript
- Nestjs
- PostgreSQL
- Stripe (payment gateway)

## Features

- [x] User Authentication and Authorization
  - login
  - register
  - JWT Authorization
- [x] Roles (admin, user)
  - admin can up user to admin And vice versa
- [x] Movie Management

  - admin can create, update and delete movies
  - Movies are categorized by genre.
  - user can filter movies by ( name, category, showTime and between tow dates)
  - pagination response for optimization

- [x] Cloudflare R2 integration
  - to upload movies poster as (image or video)
- [x] Reservation Management

  - user can create order for an movie and payment
  - after payment success user receives an email with ticket details
  - user can cancel reservation movie and refund money

- [x] Scheduling
  - An hour before the movie is shown, an email is sent to users to remind them of the show time.
- [x] Emails Notifications
  - send emails to user (create order, payment success, refund order and movie show time)
- [x] Integration Testing (jest)
  - created a test for all services and controllers in app

## How To Install

Run from the repository root (workspace root). Do not create per-app lockfiles.

```bash
> npm i -g pnpm
> pnpm install
```

## Run App (in dev env)

```bash
> pnpm --filter movie_reservation_api start:dev
# or from repository root: pnpm dev
```

## Run App (in production)

```bash
> pnpm --filter movie_reservation_api build
> pnpm --filter movie_reservation_api start:prod
```

## Database Migrations

`synchronize` is disabled. Apply migrations before starting the API on a fresh database:

```bash
pnpm --filter movie_reservation_api migration:run
```

Production build command:

```bash
pnpm --filter movie_reservation_api build
pnpm --filter movie_reservation_api migration:run:prod
```

Other scripts: `migration:show`, `migration:revert`, `migration:generate`, `migration:create`. See `src/database/MIGRATIONS.md` for details and existing-database notes.

## Tests

```bash
> pnpm --filter movie_reservation_api test
> pnpm --filter movie_reservation_api test:cov
> pnpm --filter movie_reservation_api test:e2e
```

# Env file

Copy `apps/api/.env.example` to `apps/api/.env` and fill values:

```js
// APP
PORT: number;
JWT_KEY: string;
// Optional, default 30d
JWT_EXPIRES_IN: string;
NODE_ENV: 'test' | 'dev' | 'prod';
HOST: string;
// DB
DB_NAME: string;
DB_HOST: string;
DB_PORT: number;
DB_USERNAME: string;
DB_PASSWORD: string;
// payment
STRIPE_SK: string;
STRIPE_PK: string;
STRIPE_WEBHOOK_SK: string;
// email smtp
SMTP_HOST: string;
SMTP_PORT: number;
SMTP_SECURE?: 'true' | 'false';
SMTP_USER?: string;
SMTP_PASSWORD?: string;
// cloudflare r2
R2_ACCOUNT_ID: string;
R2_ACCESS_KEY_ID: string;
R2_SECRET_ACCESS_KEY: string;
R2_BUCKET: string;
R2_PUBLIC_URL: string; // public bucket URL, e.g. https://pub-xxx.r2.dev
```

The API validates `.env` on boot with `src/common/config/env.validation.ts` (class-validator) and groups it into typed objects (`app`, `db`, `jwt`, `stripe`, `email`, `r2`) via `src/common/config/config.ts` (`ConfigEnv`, interfaces in `env.interface.ts`). All values above are required except `PORT`, `HOST` and `JWT_EXPIRES_IN`; `R2_PUBLIC_URL` must be a valid URL.

#

#### With thanks and appreciation to [roadmap.sh](https://roadmap.sh/)

## [Project Page](https://roadmap.sh/projects/movie-reservation-system)
