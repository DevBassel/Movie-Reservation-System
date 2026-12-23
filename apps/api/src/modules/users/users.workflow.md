# Users Module Workflow

## Purpose

User CRUD, profile retrieval, admin promotion/demotion, and optional startup admin seeding.

## Endpoints

| Method | Path | Access | Handler |
| --- | --- | --- | --- |
| `GET` | `/api/v1/users` | Admin | `UsersController.findAll` |
| `GET` | `/api/v1/users/profile` | Authenticated | `UsersController.getProfile` |
| `GET` | `/api/v1/users/profile/:id` | Admin | `UsersController.findOne` |
| `PATCH` | `/api/v1/users/:id` | Authenticated | `UsersController.update` |
| `PATCH` | `/api/v1/users/:id/admin?type=up\|down` | Admin | `UsersController.setAdmin` |
| `DELETE` | `/api/v1/users/:id` | Admin | `UsersController.remove` |

## Startup Admin Seed

```mermaid
flowchart TD
    A["UsersModule.onModuleInit"] --> B{"ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD all set?"}
    B -- "No" --> C["Skip seeding"]
    B -- "Yes" --> D["UsersService.seedAdmin"]
    D --> E["findOne by email"]
    E --> F{"Admin already exists?"}
    F -- "Yes" --> C
    F -- "No" --> G["bcrypt hash password, cost 10"]
    G --> H["Save User with role admin"]
    H --> I{"Unique violation 23505?"}
    I -- "Yes" --> C
    I -- "No" --> J["Admin seeded, log checked"]
```

## User Management Flow

```mermaid
flowchart TD
    A["Request /users/*"] --> B["Global AuthenticationGuard"]
    B --> C["RoleGuard checks @SetRoles"]
    C --> D{"Operation"}
    D -- "GET /users" --> E["findAll: select id, email, name, role"]
    D -- "GET /users/profile" --> F["findOne by CurrentUser id"]
    D -- "GET /users/profile/:id" --> G["findOne by route id"]
    D -- "PATCH /users/:id" --> H["update: save merged user fields"]
    D -- "PATCH /users/:id/admin" --> I{"type is up or down?"}
    I -- "No" --> J["400 Bad Request: invalid type"]
    I -- "Yes" --> K{"User exists?"}
    K -- "No" --> L["404 Not Found: user not found"]
    K -- "Yes" --> M["Set role admin if up, user if down"]
    D -- "DELETE /users/:id" --> N["Delete user by id"]
```

## Promotion / Demotion Sequence

```mermaid
sequenceDiagram
    participant Admin
    participant Controller as UsersController
    participant Service as UsersService
    participant DB as User Repository

    Admin->>Controller: PATCH /users/:id/admin?type=up
    Controller->>Service: setAdmin(userId, type)
    Service->>DB: findOne({ id }) select basic fields
    DB-->>Service: user or null
    alt user not found
        Service-->>Controller: 404 user not found
    else invalid type
        Service-->>Controller: 400 invalid type
    else valid
        Service->>DB: save { ...user, role: admin/user }
        DB-->>Service: updated user
        Service-->>Controller: msg with updated name and role
    end
```

## Rules and Quirks

- `UsersService.create` hashes password with bcrypt (cost 10), returns `{ msg: 'users is created' }`, and sends the welcome `JoinUserTemp` email fire-and-forget.
- Duplicate email on create (`23505`) becomes `409 ConflictException('user already exist')`.
- All reads select only `id`, `email`, `name`, `role`; `password` is also `@Exclude()`d on the entity.
- `findCredentials` is the only query selecting `password`, used by login.
- `PATCH /users/:id` currently has no ownership/role restriction beyond global authentication.
- Known quirk: `UsersService.update` does not await `findOne` before `save`.
- `PATCH /users/:id/admin` validates `type` against `up` / `down` in the service; the `SetAdminType` enum contains a `dwon` typo value.
- `DELETE /users/:id` returns TypeORM `DeleteResult` and does not check whether the user existed.
