# Reservat Module Workflow

## Purpose

Seat-level reservations: creates reservations after successful payment, lists/reads a user's reservations, supports scheduler reminder queries, and releases seats on order removal.

## Endpoints

| Method | Path | Access | Handler |
| --- | --- | --- | --- |
| `GET` | `/api/v1/reservat` | Authenticated | `ReservatController.findAll` |
| `GET` | `/api/v1/reservat/admin` | Admin only | `ReservatController.findAllForAdmin` |
| `GET` | `/api/v1/reservat/:id` | Authenticated | `ReservatController.findOne` |

Internal service methods used by other modules:
- `ReservatService.create` called by `PaymentService.successPaymentHandel`.
- `ReservatService.remove` called by `OrderService.remove` and payment rollback.
- `OrderService.cancelForAdmin` calls `ReservatService.removeInTransaction` with the order owner's ID so the reservation, seat counter and order status change in one transaction.
- `ReservatService.findAllOfUssers` called by `SchedulingService`.

## Create Reservation Flow

```mermaid
flowchart TD
    A["ReservatService.create(dto, userId)"] --> B["Begin transaction"]
    B --> C["Lock Movie FOR UPDATE pessimistic_write"]
    C --> D{"Movie exists?"}
    D -- "No" --> E["404 Not Found: movie not found"]
    D -- "Yes" --> F{"seatLabels non-empty?"}
    F -- "No" --> G["400: seat labels are required"]
    F -- "Yes" --> H{"Duplicate seatLabels?"}
    H -- "Yes" --> I["400: duplicate seat labels"]
    H -- "No" --> J{"All labels valid in movie layout?"}
    J -- "No" --> K["400: invalid seats for this movie"]
    J -- "Yes" --> L["Load existing Reservats for movie"]
    L --> M{"Any label already reserved?"}
    M -- "Yes" --> N["409: seats already reserved"]
    M -- "No" --> O{"movie.seats - movie.reservs >= seats?"}
    O -- "No" --> P["400: not enough seats"]
    O -- "Yes" --> Q["movie.reservs += seats and save Movie"]
    Q --> R["Save Reservat { movieId, userId, seats, seatLabels }"]
    R --> S["Commit transaction"]
```

## List / Read Flow

```mermaid
flowchart TD
    A["GET /reservat?page&limit"] --> B["Query user's Reservats ORDER BY createdAt DESC"]
    B --> C["Join movie + poster, explicit selects"]
    C --> D["pagination(): page >= 1, limit clamped 10..20"]
    D --> E["Map public poster URLs"]
    E --> F["Return { data, total, pages, page, limit }"]
    A1["GET /reservat/admin?page&limit"] --> B1["Require admin role"]
    B1 --> C1["List all reservations by createdAt DESC, id DESC with customer and movie details"]
    C1 --> D1["Paginate with the same page and limit bounds"] --> F
    A2["GET /reservat/:id"] --> G["Query Reservat id AND userId = current user"]
    G --> H["Join movie + poster, explicit selects"]
    H --> I{"Found?"}
    I -- "No" --> J["404 Not Found: reservat not found"]
    I -- "Yes" --> K["Map public poster URLs and return"]
```

## Scheduler Query Flow

```mermaid
flowchart TD
    A["findAllOfUssers(showtime, currentDate)"] --> B["Join reservat.movie, reservat.user, movie.poster"]
    B --> C["Filter movie.showtime BETWEEN currentDate AND showtime"]
    C --> D["Select reservation, user, movie, poster fields"]
    D --> E["Map public poster URLs"]
    E --> F["Return reservations with user contact data"]
```

## Remove / Release Seats Flow

```mermaid
flowchart TD
    A["ReservatService.remove(id, userId)"] --> B["Begin transaction"]
    B --> C["Lock Reservat where id AND userId FOR UPDATE"]
    C --> D{"Reservat exists?"}
    D -- "No" --> E["404 Not Found: reservat not found"]
    D -- "Yes" --> F["Lock Movie where id = reservat.movieId FOR UPDATE"]
    F --> G{"Movie exists?"}
    G -- "No" --> H["Delete Reservat"]
    G -- "Yes" --> I["movie.reservs = max(0, movie.reservs - reservat.seats)"]
    I --> J["Save Movie"]
    J --> H
    H --> K["Commit transaction"]
```

## Rules

- `Reservat` entity fields: `id`, `userId`, `movieId`, `seats`, `seatLabels[]`, `createdAt`.
- Create and remove both use transactions with pessimistic write locks to serialize seat allocation against order creation and other reservations.
- Seat labels are validated with `SEAT_LABEL_PATTERN` DTO validation and against the movie's current layout.
- `movie.reservs` is incremented by `seatLabels.length` on create and decremented by the same reservation's `seats` on removal, floored at zero.
- User-facing reads are scoped by current user id. The admin list includes customer name and email, movie title and showtime, and seat counts and labels. Missing customers or movies leave their IDs available on the reservation.
- Existing spelling is part of the API: `Reservat`, `findAllOfUssers`, `reservs`.
