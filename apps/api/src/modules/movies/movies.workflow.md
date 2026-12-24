# Movies Module Workflow

## Purpose

Movie catalog CRUD, filters/pagination, poster management, and seat-map queries.

## Endpoints

| Method | Path | Access | Handler |
| --- | --- | --- | --- |
| `POST` | `/api/v1/movies` | Admin, multipart `poster` | `MoviesController.create` |
| `GET` | `/api/v1/movies` | Authenticated | `MoviesController.findAll` |
| `GET` | `/api/v1/movies/:id/seats` | Authenticated | `MoviesController.getSeatMap` |
| `GET` | `/api/v1/movies/:id` | Authenticated | `MoviesController.findOne` |
| `PATCH` | `/api/v1/movies/:id` | Admin | `MoviesController.update` |
| `PATCH` | `/api/v1/movies/:id/poster` | Admin, multipart `poster` | `MoviesController.updatePoster` |
| `DELETE` | `/api/v1/movies/:id` | Admin | `MoviesController.remove` |

## Create Movie Flow

```mermaid
flowchart TD
    A["POST /movies multipart poster"] --> B["RoleGuard requires admin"]
    B --> C["Validate CreateMovieDto"]
    C --> D["Find category by categoryId"]
    D --> E{"Category exists?"}
    E -- "No" --> F["404 Not Found: category not found"]
    E -- "Yes" --> G["slugify(title)"]
    G --> H{"Slug non-empty?"}
    H -- "No" --> I["400 Bad Request: title must produce a valid slug"]
    H -- "Yes" --> J["Resolve seat layout"]
    J --> K{"Layout input valid?"}
    K -- "No" --> L["400 Bad Request"]
    K -- "Yes" --> M["MediaService.create(poster)"]
    M --> N["Resize and upload good + low poster to R2"]
    N --> O["Save Media row"]
    O --> P["Save Movie { ...dto, rows, seatsPerRow, seats, slug, poster }"]
    P --> Q{"Save failed?"}
    Q -- "Yes, 23505" --> R["Delete uploaded media"]
    R --> S["409 Conflict: movie slug already exists"]
    Q -- "Yes, other" --> T["Delete uploaded media"]
    T --> U["Rethrow error"]
    Q -- "No" --> V["Return movie with public poster URLs"]
```

## Seat Layout Resolution

```mermaid
flowchart TD
    A["CreateMovieDto layout fields"] --> B{"rows and seatsPerRow both provided?"}
    B -- "Only one provided" --> C["400: rows and seatsPerRow must be provided together"]
    B -- "Both provided" --> D{"rows >= 1 and seatsPerRow >= 1?"}
    D -- "No" --> E["400: must be positive"]
    D -- "Yes" --> F["rows, seatsPerRow, seats = rows * seatsPerRow"]
    B -- "Neither provided" --> G{"seats provided?"}
    G -- "No" --> H["400: seats or rows and seatsPerRow required"]
    G -- "Yes" --> I{"seats >= 1?"}
    I -- "No" --> J["400: seats must be positive"]
    I -- "Yes" --> K["rows = ceil(seats / 10), seatsPerRow = 10, seats = rows * 10"]
```

## List / Filter Flow

```mermaid
flowchart TD
    A["GET /movies?page&limit&category&name&showTime&betweenTime"] --> B["Build query with category + poster joins"]
    B --> C["Optional category: LOWER(name) equality"]
    C --> D{"showTime / betweenTime date strings valid?"}
    D -- "No" --> E["400 Bad Request: valid date required"]
    D -- "Yes" --> F{"betweenTime > showTime?"}
    F -- "Yes" --> G["400: betweenTime must be before or equal to showTime"]
    F -- "No" --> H["Apply showtime range filter"]
    H --> I["Optional name: case-insensitive LIKE %name%"]
    I --> J["pagination(): page >= 1, limit clamped 10..20"]
    J --> K["Map each movie to public poster URLs"]
    K --> L["Return { data, total, pages, page, limit }"]
```

## Seat Map Flow

```mermaid
flowchart TD
    A["GET /movies/:id/seats"] --> B["Find movie id, rows, seatsPerRow, seats"]
    B --> C{"Movie exists?"}
    C -- "No" --> D["404 Not Found: movie not found"]
    C -- "Yes" --> E["Resolve layout"]
    E --> F["Load Reservats for movie"]
    E --> G["Load PENDING Orders with expiresAt > now"]
    F --> H["Reserved seat labels set"]
    G --> I["Pending seat labels set"]
    H --> J["Filter labels to layout"]
    I --> J
    J --> K["Dedupe labels; reserved wins over pending"]
    K --> L["Return { movieId, rows, seatsPerRow, reservedSeats[], pendingSeats[] }"]
```

## Update Movie Flow

```mermaid
flowchart TD
    A["PATCH /movies/:id"] --> B["Find movie; 404 if missing"]
    B --> C{"categoryId provided?"}
    C -- "Yes" --> D["Check category exists; 404 if missing"]
    C -- "No" --> E["Continue"]
    D --> E
    E --> F["Resolve requested layout change"]
    F --> G{"Layout changed?"}
    G -- "Yes" --> H["Load active pending orders and reservats"]
    H --> I{"Any bookable seat label outside new layout?"}
    I -- "Yes" --> J["409: booked seats outside new layout"]
    I -- "No" --> K{"movie.reservs + pending seats > new capacity?"}
    K -- "Yes" --> L["409: capacity smaller than active bookings"]
    K -- "No" --> M["Merge payload; regenerate slug if title changed"]
    G -- "No" --> M
    M --> N["Update movie in DB"]
    N --> O{"Unique violation 23505?"}
    O -- "Yes" --> P["409: movie slug already exists"]
    O -- "No" --> Q["Return fresh findOne(id)"]
```

## Poster Update / Delete Flow

```mermaid
sequenceDiagram
    participant Admin
    participant Controller as MoviesController
    participant Service as MoviesService
    participant Media as MediaService
    participant R2 as Cloudflare R2
    participant DB as Movie Repository

    Admin->>Controller: PATCH /movies/:id/poster file
    Controller->>Service: updatePoster(id, file)
    Service->>Service: findOne(id) or 404
    Service->>Media: create(new file)
    Media->>R2: upload good + low variants
    Media->>Media: save Media row
    Service->>DB: save movie with new poster
    alt save fails
        Service->>Media: delete(newPoster.cloudId)
    else save succeeds
        Service->>Media: delete(oldPosterCloudId) if exists
        Service-->>Controller: movie with public poster URLs
    end
```

```mermaid
flowchart TD
    A["DELETE /movies/:id"] --> B["findOne(id); 404 if missing"]
    B --> C["Delete movie row"]
    C --> D{"Movie has poster.cloudId?"}
    D -- "Yes" --> E["MediaService.delete(cloudId): delete R2 good + low objects and Media row"]
    D -- "No" --> F["Return DeleteResult"]
    E --> F
```

## Rules

- All routes are authenticated; writes require `admin`.
- Poster upload uses `FileInterceptor('poster')` and in-memory `BufferedUpload`.
- Creating a movie fetches and saves `poster` as a `Media` entity; returned movies expose public URLs via `MediaService.withPublicPoster`.
- Film field spelling is intentionally `discription`; do not rename public API fields.
- `pagination` clamps `limit` to `10..20` and enforces `page >= 1`.
- Layout updates must preserve all seats referenced by active pending orders and existing reservations, and capacity must fit `movie.reservs + pending seats`.
- `PATCH /movies/:id` declares `FileInterceptor` but does not accept/update a poster; poster updates use `PATCH /movies/:id/poster`.
