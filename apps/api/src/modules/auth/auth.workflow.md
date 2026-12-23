# Auth Module Workflow

## Purpose

Handles public registration/login and JWT authentication for the rest of the API.

## Endpoints

| Method | Path | Access | Handler |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public (`@Public()`) | `AuthController.register` |
| `POST` | `/api/v1/auth/login` | Public (`@Public()`) | `AuthController.login` |

## Registration Flow

```mermaid
flowchart TD
    A["POST /auth/register"] --> B["ValidationPipe validates CreateUserDto"]
    B --> C["AuthController.register"]
    C --> D["AuthService.register"]
    D --> E["UsersService.create"]
    E --> F["bcrypt hash password, cost 10"]
    F --> G["Save User"]
    G --> H{"Email already exists? 23505"}
    H -- "Yes" --> I["409 Conflict: user already exist"]
    H -- "No" --> J["Send welcome email via EmailsService"]
    J --> K["Return { msg: 'users is created' }"]
```

## Login Flow

```mermaid
sequenceDiagram
    participant Client
    participant Controller as AuthController
    participant Auth as AuthService
    participant Users as UsersService
    participant Tokens as TokenService

    Client->>Controller: POST /auth/login { email, password }
    Controller->>Auth: login(loginData)
    Auth->>Users: findCredentials(email)
    Users-->>Auth: user with password hash or null
    alt user missing or bcrypt.compare fails
        Auth-->>Controller: 401 Unauthorized
        Controller-->>Client: Invalid email or password
    else valid credentials
        Auth->>Tokens: issue(user.id, claims { id, email, name, role })
        Tokens-->>Auth: accessToken (JWT, default TTL 30d)
        Auth-->>Controller: { access_token }
        Controller-->>Client: 200 OK { access_token }
    end
```

## Authenticated Request Flow

```mermaid
flowchart TD
    A["Incoming request"] --> B["Global AuthenticationGuard"]
    B --> C{"Route marked @Public()?"}
    C -- "Yes" --> D["Allow without JWT"]
    C -- "No" --> E["JwtAuth.validate(claims)"]
    E --> F{"sub/id integer and user exists?"}
    F -- "No" --> G["401 Unauthorized"]
    F -- "Yes" --> H["Attach JwtPayload { id, name, email, role }"]
    H --> I{"Route has @UseGuards(RoleGuard)?"}
    I -- "No" --> J["Continue to controller"]
    I -- "Yes" --> K{"@SetRoles metadata present?"}
    K -- "No" --> J
    K -- "Yes" --> L{"user.role included in required roles?"}
    L -- "No" --> M["403 Forbidden"]
    L -- "Yes" --> J
```

## Rules and Configuration

- Roles: `user`, `admin` (`RoleType`).
- JWT config comes from `AuthenticationModule.forRootAsync`: secret `JWT_KEY`, TTL `JWT_EXPIRES_IN` (default `30d`), `refreshToken: false`.
- `JwtAuth` re-checks the user in the database on every request and accepts legacy `claims.id` as fallback for `claims.sub`.
- `RoleGuard` allows any authenticated user when no `@SetRoles` metadata is present.
- `AuthModule` imports `UsersModule` and registers `JwtAuth` in the authentication registry.
- `POST /auth/login` uses `@HttpCode(200)`.
