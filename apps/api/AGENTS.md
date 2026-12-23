# AGENTS.md — apps/api (`movie_reservation_api`)

Guidance for coding agents working in the API app. Workspace commands and layout: [root AGENTS.md](../../AGENTS.md).

Movie Reservation System — a NestJS 12 (TypeScript) REST API running on `@nestjs/platform-node`'s `NodeAdapter` (no Express), backed by PostgreSQL (TypeORM), with seat-level reservations, a 10-minute order payment window + expiry job, Stripe payments/refunds behind a gateway abstraction, Cloudflare R2 poster uploads (good + low variants), Nodemailer/Handlebars email notifications, and a scheduled hourly reminder job.

Entry point: `src/main.ts` → `AppModule` (`src/app.module.ts`).

Global runtime setup in `src/main.ts`:
- `NodeAdapter` from `@nestjs/platform-node` (Nest 12 platform packages are ESM-only; app compiles with `module: nodenext` to CJS and runs on Node >=20)
- Creates `./logs` at boot (relative to working directory)
- Global route prefix: `/api/v1`
- `ValidationPipe({ whitelist: true })` (strips unknown body fields)
- CORS enabled
- `ClassSerializerInterceptor` enabled
- `rawBody: true` (required for Stripe webhook signature verification)

## Commands

Package manager: **pnpm** (single workspace lockfile at repository root). Run from repository root with `--filter movie_reservation_api`, or from `apps/api` directly.

```bash
pnpm install                                   # from repository root
pnpm --filter movie_reservation_api start:dev  # watch mode (alias: dev)
pnpm --filter movie_reservation_api build      # nest build -> dist/ (copies .hbs assets)
pnpm --filter movie_reservation_api start:prod # node dist/main
pnpm --filter movie_reservation_api lint       # eslint --fix on src/test
pnpm --filter movie_reservation_api format     # prettier --write on src/test
pnpm --filter movie_reservation_api typecheck  # tsc --noEmit
pnpm --filter movie_reservation_api test       # unit tests (*.spec.ts under src/), Jest 30 ESM + verbose
pnpm --filter movie_reservation_api test:watch
pnpm --filter movie_reservation_api test:cov
pnpm --filter movie_reservation_api test:e2e   # jest --config ./test/jest-e2e.json (requires real env/DB)
pnpm --filter movie_reservation_api stripe     # stripe listen --forward-to http://localhost:3000/api/v1/payment/webhook
pnpm --filter movie_reservation_api migration:run      # apply pending migrations
pnpm --filter movie_reservation_api migration:revert   # revert last applied migration
pnpm --filter movie_reservation_api migration:show     # list applied/pending migrations
pnpm --filter movie_reservation_api migration:generate src/database/migrations/<Name>
pnpm --filter movie_reservation_api migration:create src/database/migrations/<Name>
pnpm --filter movie_reservation_api migration:run:prod # TypeORM CLI against dist (after build)
pnpm --filter movie_reservation_api seed               # idempotent demo data seed from src
pnpm --filter movie_reservation_api seed:prod          # seed from dist (after build)
```

- Unit tests live in `src/modules/<feature>/specs/*.spec.ts` (or `src/common|database/specs/` for shared code).
- Specs use `RootTestingModule()` from `test/utils/root-test.module.spec.ts`, which registers all controllers/services with mocked repository factories (`values` object), mocked `R2Service`, and a mocked `PAYMENT_GATEWAY` token. Add new services/controllers/repository tokens/providers there when introducing a module.
- `test/app.e2e-spec.ts` is the only e2e test and boots the full `AppModule`; it needs all env vars and a reachable PostgreSQL DB. Boot also starts the scheduling and order-expiry cron jobs.
- `OrderExpiryService` starts its cron in `onModuleInit` and cancels it in `onModuleDestroy`; `SchedulingService.commingMovie()` registers its job without storing/canceling it. Keep this in mind when tests initialize modules (`app.close()` or explicit destroy) and when adding timers/specs.

## Formatting & Linting

- Prettier: single quotes, trailing commas everywhere (`.prettierrc`).
- ESLint: `@typescript-eslint/recommended` + `plugin:prettier/recommended`; `no-explicit-any` is disabled, explicit return types not required.
- TypeScript: `module: nodenext`, `moduleResolution: nodenext`, `isolatedModules: true`, CommonJS output (no `"type": "module"`), decorators enabled, `strictNullChecks: false`, `noImplicitAny: false`. Type-only imports used in decorated signatures must use `import type`.
- Imports use absolute paths from this app root: `src/...` and `test/...` (configured via `baseUrl: "./"` and Jest `moduleNameMapper`).

## Architecture

```
apps/api/
  env.d.ts
  src/
    main.ts
    app.module.ts
    common/
      config/
        env.interface.ts                 typed IENV groups (app, db, jwt, stripe, email, r2, admin)
        env.validation.ts                class-validator EnvironmentVariables schema + validateEnv
        config.ts                        ConfigEnv() maps flat env vars to IENV object
        specs/                           env.validation + config specs
      pagination/pagination.ts           shared { data, total, pages, page, limit }
      storage/
        interfaces/buffered-upload.interface.ts  framework-agnostic uploaded file shape (buffer, mimetype, ...)
        r2.module.ts                     @Global R2Module exporting R2Service
        r2.service.ts                    Cloudflare R2 (S3 API) uploadBuffer/uploadFile/getPublicUrl/deleteFile
        specs/                           R2 service specs
      utils/
        decimal.transformer.ts           numeric(10,2) <-> number transformer
        slugify.ts                       shared slug generator
    database/
      data-source.ts                     TypeORM CLI DataSource (loads dotenv + ConfigEnv)
      data-source-options.ts             shared postgres options (explicit entities, migrations glob, no sync)
      entities.ts                        explicit ENTITIES list (Category, Media, Movie, Order, Reservat, User)
      database.module.ts                 TypeORM forRootAsync (Postgres) using shared options
      migrations/                        timestamped migration classes
      seeds/
        seed-data.ts                     demo categories/movies/users/orders data
        seed.ts                          idempotent demo seed runner (exports seedDatabase/buildPosterUrls/resolveShowtime)
      specs/                             database config specs
      MIGRATIONS.md                      migration + seeding workflow and commands
    modules/
      auth/                              register, login, JWT bearer provider, RoleGuard
        decorators/role.decorator.ts     @SetRoles(...) + ROLE_KEY
        guards/role.guard.ts             role metadata enforcement
        dto/jwt-payload.dto.ts           JwtPayload { id, name, email, role }
        interfaces/auth-request.interface.ts
        providers/jwt-auth.provider.ts   JwtBearerProvider subclass (re-checks user in DB)
        specs/                           controller/service/integration specs
        auth.workflow.md
      users/                             user CRUD, profile, promote/demote admin, startup admin seed
      category/                          movie categories with unique slugs
      movies/                            movie CRUD, filters, pagination, posters, seat-map endpoint
        utils/seat-layout.ts             A1-style labels, layout resolution/validation
      media/                             Media entity + dual-variant R2 upload/delete wrapper
      emails/                            @Global module; Nodemailer + Handlebars templates
        templates/
          layouts/layout.hbs
          views/*.hbs
          renderers/*.template.ts        compile views with shared layout/helper
          index.ts                       exported template renderer functions
      reservat/                          seat-level reservations (internal create/remove + user list/find)
      order/                             order lifecycle, transactional creation, expiry cron
        order.constants.ts               PAYMENT_WINDOW_MINUTES = 10
        order-expiry.service.ts          cron every 10 minutes -> OrderService.expireOverdueOrders
      payment/                           Stripe gateway abstraction, payment intents, webhook, refunds
        interfaces/payment-gateway.interface.ts  PAYMENT_GATEWAY symbol + contracts
        stripe-payment.gateway.ts        Stripe SDK implementation
      scheduling/                        node-schedule hourly reminder job
  test/
    app.e2e-spec.ts
    jest-e2e.json
    utils/root-test.module.spec.ts       shared testing module factory
    utils/testFile.ts                    fake Multer file fixture
```

Module layout convention per feature: `<name>.module.ts`, `<name>.controller.ts`, `<name>.service.ts`, `dto/`, `entities/`, `enums/`, `interfaces/`, `specs/`. Each module also has `<name>.workflow.md` with an endpoint table and mermaid flows; update it when changing endpoints/behavior.

### Auth & Roles

- Roles (`src/modules/auth/enums/roleType.enum.ts`): `user`, `admin`.
- Auth uses `@nestjs/authentication` (`AuthenticationModule.forRootAsync` in `AppModule` via `ConfigService<IENV>`): access-token `ttl` from `JWT_EXPIRES_IN` (default `30d`), secret `JWT_KEY` (`allowShortSecret` for short local secrets), `refreshToken: false`. `TokenService.issue` signs the access token; `AuthService.login` returns `{ access_token }` (HTTP 200).
- JWT payload (`JwtPayload`): `{ id, name, email, role }`. `JwtAuth` extends `JwtBearerProvider` and re-checks the user exists via `UsersService.findOne({ id })`; it accepts `claims.sub` or legacy `claims.id`.
- Global `AuthenticationGuard` protects routes by default. Mark public routes with `@Public()` (auth controller, payment webhook). Use `@UseGuards(RoleGuard)` with `@SetRoles(RoleType.ADMIN)` for role checks; `RoleGuard` allows any authenticated user when no `@SetRoles` metadata is present. Controllers read the authenticated user with `@CurrentUser() user: JwtPayload` from `@nestjs/authentication`.
- `UsersService.create` hashes password with bcrypt (cost 10), catches unique violation `23505` → 409, and sends welcome email. `AuthService.login` verifies bcrypt (returns 401 on bad credentials); `UsersService.findCredentials` selects the password field only for login. `UsersModule.onModuleInit` calls `UsersService.seedAdmin` when all `ADMIN_*` env vars are set.
- Known quirk: `UsersService.update` does not `await` `findOne` before saving (and does not hash password updates).

### Domain Flow (Seats / Orders / Payments)

Entities: `Movie` has `rows`, `seatsPerRow`, `seats` (capacity `rows * seatsPerRow`), `price` (`numeric(10,2)`), `reservs` counter; `Order` has `seats`, `seatLabels text[]`, `expiresAt`, `total numeric(10,2)`, partial unique index on `(userId, movieId)` for `pending`/`successed`; `Reservat` has `seats`, `seatLabels text[]`, 1:1 with movie (one reservat per movie per order). Seat labels are `A1`-style row letters (`A`..`Z`, `AA`..) + 1-based column; default layout if legacy `rows`/`seatsPerRow` absent is 10 seats/row (`resolveMovieLayout`).

1. `POST /api/v1/order` (`OrderService.create`, body `{ movieId, seatLabels }`): runs in a transaction with `Movie` row locked `pessimistic_write`; rejects if movie missing, user already has a `successed` order or unexpired `pending` order for that movie, or showtime has passed (`410`); marks user's expired `pending`/`failed` orders for that movie `canceled` (stale payment IDs canceled after commit); validates non-empty/unique labels against layout; computes available = `movie.seats - movie.reservs - active pending seats`; rejects labels already in pending orders or reservats; creates `Order` `status: pending`, `total: price * seats`, `expiresAt: now + 10 minutes`; sends create-order email (public poster URL, seats, expiry); returns order fields.
2. `POST /api/v1/payment/pay` (`PaymentService.pay`, body `{ orderId }`, user-scoped): rejects `successed`/`canceled`, expired/absent `expiresAt` (`410`); if `order.paymentId` exists, retrieves intent, verifies metadata `orderId`/`userId`, returns existing active intent or rejects already-paid/canceled; otherwise creates PaymentIntent `amount: Math.round(total * 100)`, `currency: 'usd'`, metadata `{ orderId, userId, email }`, idempotency key `payment-intent-${orderId}` via `PAYMENT_GATEWAY`, then `OrderService.attachPayment` only while `pending`/`failed`; returns `{ paymentId, amount, client_secret }`.
3. `POST /api/v1/payment/webhook` (public; verifies `stripe-signature` against `rawBody` + `STRIPE_WEBHOOK_SK` through the gateway):
   - `payment_intent.canceled` → `OrderService.markCanceled` (from `pending`/`failed` only; stale conflicts ignored)
   - `payment_intent.payment_failed` → `OrderService.markFailed` (`pending` → `failed`; stale conflicts ignored)
   - `payment_intent.succeeded` → validates metadata `orderId`/`userId` (also accepts legacy `userID`); already `successed` is idempotent; `canceled` gets payment canceled/refunded; expired orders are marked `canceled` and refunded; otherwise creates seat-level `Reservat` via `ReservatService.create`, marks order `successed` with `reservatId` (rolls back reservat if status update fails), sends success-payment email.
4. `GET /api/v1/order` / `GET /api/v1/order/:id`: user-scoped, explicit column selects, paginated list. `DELETE /api/v1/order/:id`: cancels/refunds payment if `paymentId`, removes linked reservat (`ReservatService.remove`), deletes order. No status guard on delete currently.
5. `OrderExpiryService` runs `OrderService.expireOverdueOrders(now, batchSize=100)` on `*/10 * * * *` (every 10 minutes). It scans up to 10 batches of `pending`/`failed` orders with `expiresAt <= now` or `NULL`, bulk-updates matching statuses to `canceled`, then cancels/refunds only payments for orders actually canceled in that batch (concurrent webhook race safe), logging per-payment errors and returning the expired count. It catches/logs top-level errors and returns `0`.
6. `ReservatService.create` (internal, called by payment success): transaction locks `Movie`, validates non-empty/unique labels against layout, rejects labels already reserved, checks capacity, increments `movie.reservs` by seat count, saves `Reservat`. `ReservatService.remove` (called by order delete/rollback): transaction locks reservat and movie, subtracts `reservat.seats` from `movie.reservs` (clamped ≥0), deletes reservat. Reservat endpoints are read-only user-scoped: `GET /api/v1/reservat`, `GET /api/v1/reservat/:id`.

`PaymentModule` and `OrderModule` are circular — wired with `forwardRef` in modules/service constructors. `PaymentModule` binds `PAYMENT_GATEWAY` to `StripePaymentGateway`. Order statuses are `pending`, `failed`, `canceled`, `successed` (legacy spelling).

### Movies, Media, Uploads & Emails

- Movie create/update (`POST/PATCH /api/v1/movies`, admin, multipart `poster` only on create and `PATCH /api/v1/movies/:id/poster`) generates unique slug from title (`slugify`), validates category, validates layout (`seats` OR both `rows`+`seatsPerRow`; `seats` alone rounds up to full rows of 10). Layout changes are rejected (`409`) if active pending/reserved seats fall outside the new layout or capacity is too small. `GET /api/v1/movies/:id/seats` returns `{ movieId, rows, seatsPerRow, seats: [{ label, row, column, status: available|pending|reserved }] }`. `GET /api/v1/movies` filters by `category` (case-insensitive name), `name`, `showTime`, `betweenTime` (validated dates). Poster lifecycle deletes old/new R2 objects on failure or replacement; movie deletion deletes its poster.
- Posters use `FileInterceptor('poster')` from `@nestjs/platform-node` (multer memory storage); uploads use `BufferedUpload` (`src/common/storage/interfaces/buffered-upload.interface.ts`) instead of Express types. `MediaService.create` requires non-empty `image/*` buffer, resizes in parallel with `sharp` into WebP variants: good (width 1000, quality 80, prefix `movies-posters`) and low (width 300, quality 40, prefix `movies-posters/low`), uploads both via `R2Service.uploadBuffer`, saves `Media { cloudId, url, format, lowCloudId, lowUrl }` storing relative object keys, and deletes any uploaded variant on failure. `MediaService.delete(cloudId)` deletes both R2 objects + DB row.
- Internal stored paths are made public on responses via `MediaService.withPublicPoster` / `withPublicMoviePoster` / `toPublicMedia`, which call `R2Service.getPublicUrl` (leaves `http(s)` URLs untouched). Requires `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`.
- `EmailsService.sendEmail({ to, subject, html })` is fire-and-forget (Nodemailer callback logging); `EmailsModule` is `@Global`, so no import needed. Transport configured from grouped `email` config: host/port/secure plus auth only when both `SMTP_USER` and `SMTP_PASSWORD` exist.
- Email templates are Handlebars `.hbs` views in `src/modules/emails/templates/views/` rendered inside `layouts/layout.hbs` by `templates/renderers/email-renderer.ts` (cached compilation, `formatDateTime` helper in `Africa/Cairo`). Renderer functions exported from `templates/index.ts`: `JoinUserTemp`, `createOrderTemp`, `SucccessPaymentTemp`, `NotifyReservatTemp`. `nest-cli.json` copies `.hbs` assets to `dist`.

### Scheduling

- `SchedulingModule.onModuleInit()` calls `SchedulingService.commingMovie()`, which registers `schedule.scheduleJob('00 * * * *', ...)` (hourly) to email users about reservations whose movie showtime falls within the next hour (Cairo wall time converted to UTC Date). Queries via `ReservatService.findAllOfUssers`, renders `NotifyReservatTemp`.
- Be aware: this timer starts whenever `SchedulingModule` is initialized, including tests that import it.

### Database

- PostgreSQL via TypeORM (`src/database/database.module.ts`, options shared with CLI via `src/database/data-source-options.ts`), credentials from `DB_*` env vars. `ENTITIES` in `src/database/entities.ts` is the explicit entity list used by application and CLI.
- Migrations are enabled; `synchronize: false` and `migrationsRun: false` for both app and CLI. Never auto-sync schema on startup.
- CLI DataSource: `src/database/data-source.ts` (`import 'dotenv/config'` + `ConfigEnv()`); migrations live in `src/database/migrations/` and compile to `dist/database/migrations/`, loaded via glob `*{.ts,.js}`; history table `migrations`. Full workflow in `src/database/MIGRATIONS.md`.
- Migrations: `1797989162246-init.ts` (extension, tables, indexes), `1798010000000-AddSeatSelectionAndOrderExpiry.ts` (movie layout/seats check constraints, order/reservat seat labels, order expiry/indexes/partial unique active order, label backfill), `1798020000000-ChangeMoviePriceAndOrderTotalToDecimal.ts` (price/total → `numeric(10,2)`). Review `up`/`down`; never edit an applied migration.
- Seeds: `pnpm ... seed` runs `src/database/seeds/seed.ts` (`seedDatabase`) after migrations. Idempotent by slug for categories (updates), skips existing movies/users/orders; allocates available seats, creates reservats for `successed` orders, updates `movie.reservs`, leaves `paymentId` empty, uses future showtimes relative to run, and demo password `Demo@12345`. Admin seed respects `ADMIN_NAME`/`ADMIN_EMAIL`/`ADMIN_PASSWORD` overrides. Details in `MIGRATIONS.md`.
- `pagination()` (`src/common/pagination/pagination.ts`) clamps `limit` to 10–20, minimum page 1, returns `{ data, total, pages, page, limit }`. Query builders select explicit columns to limit payload size; many list/detail queries attach media with public URLs.
- Relations often use `createForeignKeyConstraints: false` with `onDelete: 'CASCADE'` in entities.
- Entity naming quirks are part of the schema/API: `Movie.discription`, `Reservat` (not Reservation), `OrderStatus.SUCCESSED`, `reservs` counter. Preserve them without a migration/compat plan.
- Money columns (`Movie.price`, `Order.total`) use `numeric(10,2)` + `decimalTransformer` so TS sees numbers; Stripe amounts convert with `Math.round(total * 100)`.

## Environment Variables

Defined in `env.d.ts` and README:

| Group | Variables |
|---|---|
| App | `PORT` (optional), `NODE_ENV` (`test`/`dev`/`prod`), `HOST` (optional), `JWT_KEY`, `JWT_EXPIRES_IN` (optional, default `30d`) |
| DB | `DB_NAME`, `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD` |
| Stripe | `STRIPE_SK`, `STRIPE_PK`, `STRIPE_WEBHOOK_SK` |
| Email | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` (optional `'true'`/`'false'`), `SMTP_USER` (optional), `SMTP_PASSWORD` (optional) |
| R2 | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` (`R2_PUBLIC_URL` validated as URL) |
| Admin seed | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (optional; when all set, `UsersModule.onModuleInit` creates the admin if that email does not exist) |

`PORT`, `HOST`, `JWT_EXPIRES_IN` and optional SMTP/admin values are optional; all other env vars are required by `src/common/config/env.validation.ts` (class-validator `EnvironmentVariables` schema, validated on `ConfigModule` boot).

`.env` is gitignored; copy `apps/api/.env.example` to `apps/api/.env` and fill values. `ConfigModule.forRoot({ isGlobal: true, validate: validateEnv, load: [ConfigEnv] })` loads `.env`, validates it at boot, and exposes grouped config via `ConfigService<IENV>`:
- `app`: `{ env, port, host }` (defaults `dev`, `3000`, `localhost`)
- `db`: `{ name, host, port, username, password }` — consumed by `TypeOrmModule.forRootAsync` in `src/database/database.module.ts`
- `jwt`: `{ secret, expiresIn }` (`expiresIn` defaults to `30d`) — consumed by `AuthenticationModule.forRootAsync` in `AppModule`
- `stripe`: `{ secretKey, publishableKey, webhookSecret }`
- `email`: `{ host, port, secure, user, password }` (defaults port 587, `SMTP_SECURE === 'true'`)
- `r2`: `{ accountId, accessKeyId, secretAccessKey, bucket, publicUrl }` — consumed by `R2Service`
- `admin`: `{ name, email, password }` — consumed by `UsersModule.onModuleInit` to seed an admin user if missing

Exceptions that still read `process.env` directly: `StripePaymentGateway` (`STRIPE_SK`, `STRIPE_WEBHOOK_SK`), `src/main.ts` (`PORT`), and `src/database/seeds/seed.ts` (`ADMIN_*`). Prefer `ConfigService<IENV>` / `ConfigEnv()` in new code.

## Conventions & Guidelines for Agents

- Use DTO classes with `class-validator` decorators; update DTOs extend `PartialType(CreateXDto)` (from `@nestjs/mapped-types`). New body fields must be validated or they will be stripped by `whitelist: true`.
- Route params are integer primary keys: use `ParseIntPipe` for new numeric IDs (old UUID guidance/docs are obsolete).
- Services throw Nest HTTP exceptions (`NotFoundException`, `BadRequestException`, `ConflictException`, `GoneException`, etc.); controllers stay thin.
- Use repository `select` / query-builder explicit selects to avoid leaking password hashes or heavy columns; `User.password` is `@Exclude()`d.
- Seat-sensitive mutations (order create, reservat create/remove, layout changes) must keep row locking/transaction semantics, validate labels with `utils/seat-layout.ts`, and account for active pending orders + reservats.
- Follow existing naming (including typos) when editing existing code; do not rename public API/field names (`discription`, `reservat`, `reservs`, `SUCCESSED`) without a migration/compat plan.
- When adding a module: register it in `AppModule`, wire its repository/service/provider tokens (including gateway mocks) into `test/utils/root-test.module.spec.ts`, add specs under `src/modules/<feature>/specs/` with pattern `<name>.controller.spec.ts` / `<name>.service.spec.ts`, and add/update `<name>.workflow.md`.
- Do not commit real credentials or `.env`; Stripe/R2/email calls should stay behind env vars. Stripe metadata/idempotency keys are part of race-safety — preserve them when editing payment flows.
- Avoid broad refactors or dependency upgrades not requested. Existing code favors explicit TypeORM query builders over relations where payload size matters.
- Use pnpm from the repository root; do not add per-app lockfiles.
- Schema changes: edit entities, list any new entity in `src/database/entities.ts`, generate or write a migration in `src/database/migrations/`, review `up`/`down`, and run `migration:run` — do not re-enable `synchronize`. If seed data/constraints are affected, update `src/database/seeds/` and `MIGRATIONS.md` too.
