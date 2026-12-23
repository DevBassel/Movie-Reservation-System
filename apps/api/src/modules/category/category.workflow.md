# Category Module Workflow

## Purpose

CRUD for movie categories with unique URL slugs.

## Endpoints

| Method | Path | Access | Handler |
| --- | --- | --- | --- |
| `POST` | `/api/v1/category` | Admin | `CategoryController.create` |
| `GET` | `/api/v1/category` | Authenticated | `CategoryController.findAll` |
| `GET` | `/api/v1/category/:id` | Authenticated | `CategoryController.findOne` |
| `PATCH` | `/api/v1/category/:id` | Admin | `CategoryController.update` |
| `DELETE` | `/api/v1/category/:id` | Admin | `CategoryController.remove` |

## Create / Update Flow

```mermaid
flowchart TD
    A["POST or PATCH /category"] --> B["RoleGuard requires admin"]
    B --> C["Validate CreateCategoryDto / UpdateCategoryDto"]
    C --> D{"Operation"}
    D -- "Create" --> E["slugify(name)"]
    E --> F{"Slug non-empty?"}
    F -- "No" --> G["400 Bad Request: name must produce a valid slug"]
    F -- "Yes" --> H["Save Category { name, slug }"]
    H --> I{"Unique violation 23505?"}
    I -- "Yes" --> J["409 Conflict: category slug already exists"]
    I -- "No" --> K["Return saved category"]
    D -- "Update" --> L["findOne by id"]
    L --> M{"Category exists?"}
    M -- "No" --> N["404 Not Found: category not found"]
    M -- "Yes" --> O{"Name provided?"}
    O -- "Yes" --> P["Regenerate slug from new name"]
    O -- "No" --> Q["Keep existing slug"]
    P --> R["Save updated category"]
    Q --> R
    R --> I
```

## Read Flow

```mermaid
flowchart LR
    A["GET /category"] --> B["findAll: select id, name, slug"]
    C["GET /category/:id"] --> D["findOne: select id, name, slug"]
    D --> E{"Found?"}
    E -- "Yes" --> F["Return category"]
    E -- "No" --> G["Return null"]
```

## Delete Flow

```mermaid
sequenceDiagram
    participant Admin
    participant Controller as CategoryController
    participant Service as CategoryService
    participant DB as Category Repository

    Admin->>Controller: DELETE /category/:id
    Controller->>Service: remove(id)
    Service->>DB: delete({ id })
    DB-->>Service: DeleteResult
    Service-->>Controller: DeleteResult
```

## Rules

- Read routes require any authenticated user; write routes require `admin`.
- Slug is generated with the shared `slugify()` utility and must be non-empty.
- Category slug has a unique index `UQ_category_slug`.
- Duplicate slug on create or update returns `409 ConflictException`.
- Update checks existence first and throws `404` if missing; delete simply returns the TypeORM `DeleteResult`.
- `CategoryService` is exported for `MoviesService` category existence checks.
