# Cinema Admin

Refine + React Router dashboard for the movie reservation API. Sign in at `/login` with an administrator account. The overview (`/`) links to live movie, category and user totals with manual refresh.

| Page | Admin actions |
| --- | --- |
| `/movies` | Search by title, filter by category and showtime, page through results, create, edit, replace posters, check seat availability and delete movies. |
| `/categories` | Create, rename and delete categories. Create a category before adding the first movie. |
| `/users` | View profiles, grant or remove admin access and delete other accounts. Role and delete controls are hidden for your own account. |

Showtimes use the browser's local time zone and are sent as ISO timestamps. An end time alone filters from now. Click a movie's reserved seat count to see available, pending and reserved seats.

## Local development

From the workspace root, run `pnpm install` and configure [the API](../api/README.md). Use an existing admin account or configure `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the API environment before startup.

Run in separate terminals:

```sh
pnpm --filter movie_reservation_api start:dev
pnpm --filter movie_reservation_dashboard dev
```

Open http://localhost:5174. The API defaults to `http://localhost:3000/api/v1`. Set `VITE_API_URL` in `apps/dashboard/.env` to match the API's `PORT` and include `/api/v1` (for example, `http://localhost:4000/api/v1`). Restart Vite after changes. Vite exposes this value to the browser. Configure R2 in the API environment for movie poster uploads.

## Architecture

- `src/App.tsx` wires providers, the protected layout, and routes. Add navigation entries to `src/lib/Resources.tsx` when the corresponding screens exist.
- `src/api/` owns the Axios client and login request. `src/providers/auth.ts` reads identity, admin role and expiry from the tab's JWT without fetching a profile on login, reload or navigation. The API enforces the current role on protected requests. A 401 or 403 triggers logout, clearing the token and in-memory query cache.
- `src/providers/data.ts` maps Refine resources to `/movies` (paginated), `/category` and `/users` (arrays). User details use `/users/profile/:id`; role changes use `PATCH /users/:id/admin?type=up|down`. The API's order and reservation lists are user-scoped.
- `src/api/admin.ts` defines response types and movie form serialization. Movie creation sends multipart data including `poster`; edits send JSON to `/movies/:id` and poster replacement sends multipart data to `/movies/:id/poster`. The seat map reads `reservedSeats` and `pendingSeats` from `/movies/:id/seats`.

## Checks

```sh
pnpm --filter movie_reservation_dashboard typecheck
pnpm --filter movie_reservation_dashboard lint
pnpm --filter movie_reservation_dashboard test
pnpm --filter movie_reservation_dashboard build
```
