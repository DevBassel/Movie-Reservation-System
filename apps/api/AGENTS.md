# AGENTS.md — apps/api (`movie_reservation_api`)

Guidance for coding agents working in the API app. Workspace commands and layout: [root AGENTS.md](../../AGENTS.md).

Movie Reservation System — a NestJS 12 (TypeScript) REST API running on `@nestjs/platform-node`'s `NodeAdapter` (no Express), backed by PostgreSQL (TypeORM), with Stripe payments/refunds, Cloudflare R2 object storage poster uploads, Nodemailer email notifications, and a scheduled hourly reminder job.

Entry point: `src/main.ts` → `AppModule` (`src/app.module.ts`).

Global runtime setup in `src/main.ts`:
- `NodeAdapter` from `@nestjs/platform-node` (Nest 12 platform packages are ESM-only; app compiles with `module: nodenext` to CJS and runs on Node >=20.19)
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
pnpm --filter movie_reservation_api build      # nest build -> dist/
pnpm --filter movie_reservation_api start:prod # node dist/main
pnpm --filter movie_reservation_api lint       # eslint --fix on src/test
pnpm --filter movie_reservation_api format     # prettier --write on src/test
pnpm --filter movie_reservation_api typecheck  # tsc --noEmit
pnpm --filter movie_reservation_api test       # unit tests (*.spec.ts under src/), Jest 30 ESM + verbose
pnpm --filter movie_reservation_api test:cov
pnpm --filter movie_reservation_api test:e2e   # jest --config ./test/jest-e2e.json (requires real env/DB)
pnpm --filter movie_reservation_api stripe     # stripe listen --forward-to http://localhost:3000/api/v1/payment/webhook
pnpm --filter movie_reservation_api migration:run      # apply pending migrations
pnpm --filter movie_reservation_api migration:revert   # revert last applied migration
pnpm --filter movie_reservation_api migration:show     # list applied/pending migrations
pnpm --filter movie_reservation_api migration:generate src/database/migrations/<Name>
pnpm --filter movie_reservation_api migration:create src/database/migrations/<Name>
pnpm --filter movie_reservation_api migration:run:prod # node/typeorm CLI against dist (after build)
```

- Unit tests live in `src/modules/<feature>/specs/*.spec.ts` (root `src/` for app-level specs).
- Specs use `RootTestingModule()` from `test/utils/root-test.module.spec.ts`, which registers all controllers/services with mocked TypeORM repositories (constant `values` object). Add new services/controllers/repository tokens there when introducing a module.
- `test/app.e2e-spec.ts` is the only e2e test and boots the full `AppModule`; it needs all env vars and a reachable PostgreSQL DB.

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
        env.interface.ts                 typed IENV groups (app, db, jwt, stripe, email, r2)
        env.validation.ts                class-validator EnvironmentVariables schema + validateEnv
        config.ts                        ConfigEnv() maps flat env vars to IENV object
        specs/                           env.validation + config specs
      pagination/pagination.ts           shared { data, total, pages, page, limit }
      storage/
        interfaces/buffered-upload.interface.ts  framework-agnostic uploaded file shape (buffer, mimetype, ...)
        r2.module.ts                     @Global R2Module exporting R2Service
        r2.service.ts                    Cloudflare R2 (S3 API) upload/delete via @aws-sdk/client-s3
        specs/                           R2 service specs
    database/
      data-source.ts                     TypeORM CLI DataSource (loads dotenv + ConfigEnv)
      data-source-options.ts             shared postgres options (entities, migrations path, no sync)
      entities.ts                        explicit ENTITIES list used by app + CLI
      database.module.ts                 TypeORM forRootAsync (Postgres)
      migrations/                        timestamped migration classes
      specs/                             database config specs
      MIGRATIONS.md                      migration workflow and commands
    modules/
      auth/                              register, login, JWT bearer provider, RoleGuard
        decorators/role.decorator.ts     @SetRoles(...) + ROLE_KEY
        interfaces/auth-request.interface.ts  AuthenticationTypes augmentation (user: JwtPayload)
        providers/jwt-auth.provider.ts   JwtBearerProvider subclass (re-checks user)
        specs/                           colocated auth tests
      users/                             user CRUD + promote/demote admin
      category/                          movie categories
      movies/                            movie CRUD, filters, pagination, poster upload
      media/                             Media entity + R2 upload/delete wrapper
      emails/                            @Global module; Nodemailer (Gmail) + HTML templates
      reservat/                          reservations (list/find/create/remove)
      order/                             order lifecycle (pending -> successed/failed/canceled)
      payment/                           Stripe payment intents + webhook + refunds
      scheduling/                        node-schedule hourly reminder job
  test/
    app.e2e-spec.ts
    jest-e2e.json
    utils/root-test.module.spec.ts       shared testing module factory
    utils/testFile.ts                    fake Multer file fixture
```

Module layout convention per feature: `<name>.module.ts`, `<name>.controller.ts`, `<name>.service.ts`, `dto/`, `entities/`, `enums/`, `interfaces/`, `specs/`.

### Auth & Roles

- Roles (`src/modules/auth/enums/roleType.enum.ts`): `user`, `admin`.
- Auth uses `@nestjs/authentication` (`AuthenticationModule.forRootAsync` in `AppModule` via `ConfigService<IENV>`): default expiry `30d`, override with optional `JWT_EXPIRES_IN`, secret `JWT_KEY` (`allowShortSecret` for short local secrets), `refreshToken: false`. `TokenService.issue` signs the access token; `AuthService.login` returns `{ access_token }`.
- JWT payload (`JwtPayload`): `{ id, email, name, role }`. `JwtAuth` extends `JwtBearerProvider` and re-checks the user exists via `UsersService.findOne({ id })`; it also accepts older tokens via `claims.id` fallback.
- Global `AuthenticationGuard` protects routes by default. Mark public routes with `@Public()` (auth controller, payment webhook). Use `@UseGuards(RoleGuard)` with `@SetRoles(RoleType.ADMIN)` for role checks; `RoleGuard` allows any authenticated user when no `@SetRoles` metadata is present. Controllers read the authenticated user with `@CurrentUser() user: JwtPayload` from `@nestjs/authentication`.
- `UsersService.create` hashes password with bcrypt (cost 10) and sends welcome email. `AuthService.login` verifies the bcrypt hash (returns 401 on bad credentials) and `UsersService.findCredentials` selects the password field only for login.
- Known quirk: `UsersService.update` does not await `findOne` before saving.

### Domain Flow (Tickets / Payments)

1. `POST /api/v1/order` (`OrderService.create`): rejects duplicate order for same user+movie, checks showtime not passed and seats available; creates `Order` with `status: pending`, sends create-order email.
2. `POST /api/v1/payment/pay` (`PaymentService.pay`): creates Stripe PaymentIntent (amount = `total * 100`), stores `paymentId` on order, returns `{ paymentId, amount, client_secret }`.
3. `POST /api/v1/payment/webhook` (public, verifies `stripe-signature` against `STRIPE_WEBHOOK_SK` using `req.rawBody`):
   - `payment_intent.canceled` → order `canceled`
   - `payment_intent.payment_failed` → order `failed`
   - `payment_intent.succeeded` → creates `Reservat`, updates order `successed` with `reservatId`, sends success email.
   - Note: `metadata` uses key `userId`, but `successPaymentHandel` reads `metadata.userID`; check this when touching payment flow.
4. `DELETE /api/v1/order/:id` (`OrderService.remove`): removes reservation, refunds Stripe payment (`cancelPayment`), deletes order.
5. `ReservatService.remove` decrements `movie.reservs` by 1 (not by seats count).

`PaymentModule` and `OrderModule` are circular — wired with `forwardRef` in both modules and service constructors.

### Uploads & Emails

- Posters: `FileInterceptor('poster')` imported from `@nestjs/platform-node`, multer memory storage; upload types use `BufferedUpload` (`src/common/storage/interfaces/buffered-upload.interface.ts`) instead of Express types. `R2Service.uploadFile` (`src/common/storage/r2.service.ts`) resizes images with `sharp` (width 1000, webp quality 80) and uploads to Cloudflare R2 via `@aws-sdk/client-s3` (`PutObjectCommand`), non-image files are uploaded as-is. Returns `{ name (R2 key), url (R2_PUBLIC_URL/key), format }`. `R2Service.deleteFile` uses `DeleteObjectCommand` and returns boolean. Requires `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` env vars.
- Controllers use `@CurrentUser() user: JwtPayload` from `@nestjs/authentication`; Stripe webhook uses `RawBodyRequest<NodeRequest>` from `@nestjs/platform-node`.
- `EmailsService.sendEmail({ to, subject, html })` is fire-and-forget (callback logging); `EmailsModule` is `@Global`, so no import needed.
- Email templates live in `src/modules/emails/templates/` and are plain functions returning HTML.

### Scheduling

- `SchedulingModule.onModuleInit()` calls `SchedulingService.commingMovie()`, which registers `schedule.scheduleJob('00 * * * *', ...)` (hourly) to email users about reservations whose movie showtime falls within the next hour (computed in `Africa/Cairo` time).
- Be aware: this timer starts whenever `SchedulingModule` is initialized, including tests that import it.

### Database

- PostgreSQL via TypeORM (`src/database/database.module.ts`, options shared with CLI via `src/database/data-source-options.ts`), credentials from `DB_*` env vars.
- Migrations are enabled; `synchronize: false` and `migrationsRun: false` for both app and CLI. Never auto-sync schema on startup.
- CLI DataSource: `src/database/data-source.ts` (`import 'dotenv/config'` + `ConfigEnv()`); migrations live in `src/database/migrations/`; history table `migrations`. Full workflow in `src/database/MIGRATIONS.md`.
- Unit tests (`*.spec.ts`) are excluded from `dist`; migrations compile to `dist/database/migrations/` and are loaded via glob `*{.ts,.js}`.
- Initial migration `1797975195528-InitialSchema.ts` creates `uuid-ossp` extension, all entity tables, and unique `user.email` index. Existing DBs created by the old `synchronize: true` cannot run it directly — see `MIGRATIONS.md`.
- `NODE_ENV === 'dev'` uses TypeORM `FileLogger` writing `./logs/DB.log` (`main.ts` creates `./logs` at boot relative to app working directory).
- Relations use `createForeignKeyConstraints: false` with `onDelete: 'CASCADE'` in several entities.
- `pagination()` (`src/common/pagination/pagination.ts`) clamps `limit` to 10–20, minimum page 1, returns `{ data, total, pages, page, limit }`. Query builders select explicit columns to limit payload size.
- Entity naming quirks are part of the schema/API: `Movie.discription`, `Reservat` (not Reservation), `OrderStatus.SUCCESSED`, `reservs` counter.

## Environment Variables

Defined in `env.d.ts` and README:

| Group | Variables |
|---|---|
| App | `PORT`, `NODE_ENV` (`test`/`dev`/`prod`), `HOST`, `JWT_KEY`, `JWT_EXPIRES_IN` (optional, default `30d`) |
| DB | `DB_NAME`, `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD` |
| Stripe | `STRIPE_SK`, `STRIPE_PK`, `STRIPE_WEBHOOK_SK` |
| Email | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` (optional), `SMTP_USER` (optional), `SMTP_PASSWORD` (optional) |
| R2 | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` (`R2_PUBLIC_URL` validated as URL) |
| Admin seed | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (optional; when all set, `UsersModule.onModuleInit` creates the admin if that email does not exist) |

`PORT`, `HOST` and `JWT_EXPIRES_IN` are optional; all other env vars are required by `src/common/config/env.validation.ts` (class-validator `EnvironmentVariables` schema, validated on `ConfigModule` boot).

`.env` is gitignored; copy `apps/api/.env.example` to `apps/api/.env` and fill values. `ConfigModule.forRoot({ isGlobal: true, validate: validateEnv, load: [ConfigEnv] })` loads `.env`, validates it at boot, and exposes grouped config via `ConfigService<IENV>`:
- `app`: `{ env, port, host }` (defaults `dev`, `3000`, `localhost`)
- `db`: `{ name, host, port, username, password }` — consumed by `TypeOrmModule.forRootAsync` in `src/database/database.module.ts`
- `jwt`: `{ secret, expiresIn }` (`expiresIn` defaults to `30d`) — consumed by `AuthenticationModule.forRootAsync` in `AppModule`
- `stripe`: `{ secretKey, publishableKey, webhookSecret }`
- `email`: `{ user, secret }`
- `r2`: `{ accountId, accessKeyId, secretAccessKey, bucket, publicUrl }` — consumed by `R2Service`
- `admin`: `{ name, email, password }` — consumed by `UsersModule.onModuleInit` to seed an admin user if missing

Other modules (`payment`, `emails`) still read `process.env.*` directly; new code should prefer `ConfigService<IENV>` / `ConfigEnv()`.

## Conventions & Guidelines for Agents

- Use DTO classes with `class-validator` decorators; update DTOs extend `PartialType(CreateXDto)`. New body fields must be validated or they will be stripped by `whitelist: true`.
- Use `ParseUUIDPipe` for new UUID route params where practical (existing controllers are inconsistent).
- Services throw Nest HTTP exceptions (`NotFoundException`, `BadRequestException`, `ConflictException`, etc.); controllers stay thin.
- Use repository `select` / query-builder explicit selects to avoid leaking password hashes or heavy columns; `User.password` is `@Exclude()`d.
- Follow existing naming (including typos) when editing existing code; do not rename public API/field names (`discription`, `reservat`, `reservs`, `SUCCESSED`) without a migration/compat plan.
- When adding a module: register it in `AppModule`, add its controller/service/repository tokens to `test/utils/root-test.module.spec.ts`, and add specs under `src/modules/<feature>/specs/` with the same name pattern `<name>.controller.spec.ts` / `<name>.service.spec.ts`.
- Do not commit real credentials or `.env`; Stripe/R2/email calls should stay behind env vars.
- Avoid broad refactors or dependency upgrades not requested. Existing code favors explicit TypeORM query builders over relations where payload size matters.
- Use pnpm from the repository root; do not add per-app lockfiles.
- Schema changes: edit entities, list any new entity in `src/database/entities.ts`, generate or write a migration in `src/database/migrations/`, review `up`/`down`, and run `migration:run` — do not re-enable `synchronize`.
