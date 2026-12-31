# Order Module Workflow

## Purpose

Reservation order lifecycle with a 10-minute payment window, seat locking, overdue expiry job, and reservation/refund cleanup.

## Endpoints

| Method | Path | Access | Handler |
| --- | --- | --- | --- |
| `POST` | `/api/v1/order` | Authenticated | `OrderController.create` |
| `GET` | `/api/v1/order` | Authenticated, user-scoped | `OrderController.findAll` |
| `GET` | `/api/v1/order/admin` | Admin, all customers | `OrderController.findAllForAdmin` |
| `PATCH` | `/api/v1/order/admin/:id/cancel` | Admin, all customers | `OrderController.cancelForAdmin` |
| `GET` | `/api/v1/order/:id` | Authenticated, user-scoped | `OrderController.findOne` |
| `DELETE` | `/api/v1/order/:id` | Authenticated, user-scoped | `OrderController.remove` |

## Create Order Flow

```mermaid
flowchart TD
    A["POST /order { movieId, seatLabels }"] --> B["Validate CreateOrderDto"]
    B --> C["Begin transaction"]
    C --> D["Lock Movie id FOR UPDATE pessimistic_write"]
    D --> E{"Movie exists?"}
    E -- "No" --> F["404 Not Found: movie not found"]
    E -- "Yes" --> G["Load user's orders for movie: pending, successed, failed"]
    G --> H{"Any SUCCESSED order?"}
    H -- "Yes" --> I["409: movie already has an active order"]
    H -- "No" --> J{"Any unexpired PENDING order?"}
    J -- "Yes" --> I
    J -- "No" --> K["Mark expired PENDING/FAILED orders CANCELED"]
    K --> L["Collect stale paymentIds"]
    L --> M{"movie.showtime <= now?"}
    M -- "Yes" --> N["410 Gone: reservation time is over"]
    M -- "No" --> O{"seatLabels non-empty, unique, valid in layout?"}
    O -- "No" --> P["400: invalid seat labels"]
    O -- "Yes" --> Q["Load active PENDING orders + Reservats"]
    Q --> R{"seats - reservs - pendingSeats >= requested seats?"}
    R -- "No" --> S["400: not enough seats"]
    R -- "Yes" --> T{"Any requested label already pending/reserved?"}
    T -- "Yes" --> U["409: seats already taken"]
    T -- "No" --> V["Create Order status pending, total=price*seats, expiresAt=now+10m"]
    V --> W["Commit transaction"]
    W --> X["Cancel stale payments outside transaction; log errors"]
    X --> Y["Send create-order email with poster, seats, expiresAt"]
    Y --> Z["Return order fields"]
```

## Payment Window / Expiry Flow

```mermaid
flowchart TD
    A["OrderExpiryService cron every 10 minutes '*/10 * * * *'"] --> B["OrderService.expireOverdueOrders(now)"]
    B --> C["Up to 10 batches of 100 orders"]
    C --> D["Find PENDING/FAILED where expiresAt <= now or expiresAt IS NULL"]
    D --> E{"Any found?"}
    E -- "No" --> F["Stop"]
    E -- "Yes" --> G["UPDATE matching statuses to CANCELED"]
    G --> H["Identify orders actually changed to CANCELED"]
    H --> I["For each paymentId call PaymentService.cancelPayment"]
    I --> J["Log per-payment errors; continue"]
    J --> K{"Batch < 100?"}
    K -- "Yes" --> F
    K -- "No" --> C
```

## Order Status State Diagram

```mermaid
stateDiagram-v2
    [*] --> pending: create order
    pending --> successed: payment_intent.succeeded + reservation created
    pending --> failed: payment_intent.payment_failed
    pending --> canceled: payment_intent.canceled / expiry / stale cleanup
    failed --> successed: retry payment succeeds
    failed --> canceled: expiry / canceled intent
    pending --> canceled: admin cancellation
    failed --> canceled: admin cancellation
    successed --> canceled: admin cancellation releases reservation and requests refund
    successed --> [*]: DELETE order removes reservation and refunds
    canceled --> [*]
```

## Admin Cancellation

`PATCH /order/admin/:id/cancel` takes no body. It retains the order and payment reference. Repeating a completed cancellation returns the same `{ id, status: 'canceled' }` without another payment or seat operation.

```mermaid
flowchart TD
    A["Load order by ID or return 404"] --> B{"Already canceled?"}
    B -- "Yes" --> C["Return canceled order ID and status"]
    B -- "No" --> D["Cancel or refund linked payment outside DB locks; stop on error"]
    D --> E["Begin transaction and reload order FOR UPDATE"]
    E --> F{"Canceled concurrently?"}
    F -- "Yes" --> C
    F -- "No" --> G{"Payment ID changed?"}
    G -- "Yes" --> H["409: retry cancellation"]
    G -- "No" --> I["Release linked reservation for order owner, clear reservatId and mark canceled"]
    I --> J["Commit"] --> C
```

## Read / Delete Flows

`GET /order/admin` returns `{ data, total, pages, page, limit }` newest first, with customer name/email, movie title/showtime, seats, totals, and payment and reservation references. Optional `status` filters before pagination (`pending`, `successed`, `failed`, `canceled`). Orders retain their user and movie IDs if a related record is missing.

```mermaid
flowchart TD
    AA["GET /order/admin?page&limit&status"] --> AB{"Admin?"}
    AB -- "No" --> AC["403 Forbidden"]
    AB -- "Yes" --> AD["Filter by status if supplied, left join customer and movie, paginate"]

    A["GET /order?page&limit"] --> B["Query user's orders ORDER BY createdAt DESC"]
    B --> C["Join movie + poster, explicit selects"]
    C --> D["pagination(): page >= 1, limit clamped 10..20"]
    D --> E["Map public poster URLs"]
    E --> F["Return { data, total, pages, page, limit }"]

    E["GET /order/:id"] --> F["Query order id AND userId plus movie fields"]
    F --> G{"Found?"}
    G -- "No" --> H["404 Not Found: order not found"]
    G -- "Yes" --> I["Return order"]

    J["DELETE /order/:id"] --> K["findOne scoped to current user"]
    K --> L{"order.paymentId present?"}
    L -- "Yes" --> M["PaymentService.cancelPayment: refund succeeded, cancel active"]
    L -- "No" --> N["Continue"]
    M --> N
    N --> O{"order.reservatId present?"}
    O -- "Yes" --> P["ReservatService.remove: release seats + delete reservation"]
    O -- "No" --> Q["Continue"]
    P --> Q
    Q --> R["Delete order where id AND userId"]
    R --> S["Return { msg: 'order has been removed' }"]
```

## Internal State Transition Helpers

```mermaid
flowchart LR
    A["attachPayment(id, paymentId)"] --> B["UPDATE where status IN pending, failed"]
    C["markSucceeded(id, reservatId)"] --> D["UPDATE where status IN pending, failed -> successed"]
    E["markFailed(id)"] --> F["UPDATE where status = pending -> failed (idempotent if already failed)"]
    G["markCanceled(id)"] --> H["UPDATE where status IN pending, failed -> canceled (idempotent if already canceled)"]
    B --> I["If 0 affected: ConflictException unless order missing -> 404"]
    D --> I
    F --> I
    H --> I
```

## Rules and Quirks

- Order statuses: `pending`, `failed`, `canceled`, `successed`.
- Payment window is `PAYMENT_WINDOW_MINUTES = 10`; `expiresAt = createdAt + 10 minutes`.
- Partial unique index `UQ_order_active_user_movie` allows only one `pending`/`successed` order per user + movie.
- Movie row is locked with pessimistic write in create, serializing seat-sensitive operations for that movie.
- Total is `movie.price * seatLabels.length`; money uses decimal numeric with `decimalTransformer`.
- `OrderModule` and `PaymentModule` are circular and wired with `forwardRef`.
- `OrderExpiryService` starts its cron job on module init and cancels it on destroy; it catches/logs errors and returns `0` on failure.
- `OrderService.remove` deletes the order row after canceling payment and removing its reservation, including for paid orders.
- `findAll` joins selected movie fields + poster and maps public poster URLs; `findOne` joins selected movie fields only (no poster).
