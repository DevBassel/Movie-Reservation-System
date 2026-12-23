# Media Module Workflow

## Purpose

Internal media layer that creates, stores, exposes, and deletes movie poster variants in Cloudflare R2 and PostgreSQL.

## Endpoints

No controller or HTTP endpoints. Used by `MoviesService` and `ReservatService`.

## Create Media Flow

```mermaid
flowchart TD
    A["MediaService.create(file)"] --> B{"file.buffer non-empty?"}
    B -- "No" --> C["400: movie poster should be provided"]
    B -- "Yes" --> D{"file.mimetype starts with image/?"}
    D -- "No" --> E["400: movie poster must be an image"]
    D -- "Yes" --> F["sharp variants in parallel"]
    F --> G["good: width 1000, webp quality 80, prefix movies-posters"]
    F --> H["low: width 300, webp quality 40, prefix movies-posters/low"]
    G --> I["R2Service.uploadBuffer good"]
    H --> J["R2Service.uploadBuffer low"]
    I --> K["Save Media row: cloudId, url, format, lowCloudId, lowUrl"]
    J --> K
    I --> M{"Any step throws?"}
    J --> M
    K --> M
    M -- "No" --> L["Return Media entity"]
    M -- "Yes" --> N["Delete already uploaded good/low R2 objects in parallel"]
    N --> O["Throw 400 BadRequestException with error.message"]
```

## Delete Media Flow

```mermaid
flowchart TD
    A["MediaService.delete(cloudId)"] --> B["Find Media where cloudId = fileName"]
    B --> C["Delete good R2 object"]
    B --> D{"Media row has lowCloudId?"}
    D -- "Yes" --> E["Delete low R2 object"]
    D -- "No" --> F["Resolve false"]
    C --> G["Delete Media row where cloudId = fileName"]
    E --> G
    F --> G
    G --> H["Return true"]
```

## Public URL Mapping

```mermaid
flowchart LR
    A["Stored Media path e.g. /movies-posters/uuid"] --> B["R2Service.getPublicUrl"]
    B --> C{"Starts with http(s)?"}
    C -- "Yes" --> D["Return as-is"]
    C -- "No" --> E["R2_PUBLIC_URL + '/' + path without leading slash"]
    E --> F["Public URL returned to API callers"]
```

## Rules

- `Media` stores two variants per poster: full (`cloudId`, `url`) and low (`lowCloudId`, `lowUrl`).
- Good variant: width `1000`, webp quality `80`, key prefix `movies-posters`.
- Low variant: width `300`, webp quality `40`, key prefix `movies-posters/low`.
- Stored `url` / `lowUrl` are relative R2 paths with a leading slash; public URLs are generated on read.
- Upload failures attempt to roll back any R2 objects already uploaded.
- `MediaService.delete` returns boolean success regardless of R2 delete outcomes because `R2Service.deleteFile` catches/logs errors and returns `false`.
- `R2Module` is global and provides `R2Service` built from `R2_*` environment config.
- Expected poster lifecycle is orchestrated by `MoviesService`: create media first, delete uploaded media if movie save fails, and delete old poster media after a successful poster replacement.
