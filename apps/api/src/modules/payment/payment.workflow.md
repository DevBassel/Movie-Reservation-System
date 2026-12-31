# Payment Module Workflow

## Purpose

Stripe PaymentIntent creation, webhook-driven order fulfillment/failure/cancellation, and payment cancellation/refunds.

## Endpoints

| Method | Path | Access | Handler |
| --- | --- | --- | --- |
| `POST` | `/api/v1/payment/pay` | Authenticated | `PaymentController.pay` |
| `POST` | `/api/v1/payment/webhook` | Public (`@Public()`), Stripe signature | `PaymentController.confirm` |

## Pay Flow

```mermaid
flowchart TD
    A["POST /payment/pay { orderId }"] --> B["OrderService.findOne order scoped to current user"]
    B --> C{"Order status"}
    C -- "successed" --> D["400: this order already payed"]
    C -- "canceled" --> E["400: this order is canceled"]
    C -- "pending or failed" --> F{"expiresAt exists and in future?"}
    F -- "No" --> G["410 Gone: order expired"]
    F -- "Yes" --> H{"order.paymentId already set?"}
    H -- "Yes" --> I["Stripe retrievePaymentIntent"]
    I --> J{"Metadata orderId and userId match?"}
    J -- "No" --> K["400: payment does not belong to this order"]
    J -- "Yes" --> L{"Intent status"}
    L -- "succeeded" --> M["successPaymentHandel (idempotent fulfill) then 400: this order already payed"]
    L -- "canceled" --> N["400: this payment is canceled"]
    L -- "other active" --> O["Return existing { paymentId, amount, client_secret }"]
    H -- "No" --> P["createPaymentIntent amount=round(total*100) usd"]
    P --> Q["metadata { orderId, userId, email }, idempotencyKey payment-intent-orderId"]
    Q --> R["OrderService.attachPayment(order.id, intent.id)"]
    R --> S["Return { paymentId, amount, client_secret }"]
```

## Cancel / Refund Flow

```mermaid
flowchart TD
    A["PaymentService.cancelPayment(paymentId)"] --> B{"paymentId provided?"}
    B -- "No" --> C["400: payment id is required"]
    B -- "Yes" --> D["retrievePaymentIntent(paymentId)"]
    D --> E{"Intent status"}
    E -- "succeeded" --> F["refundPayment(paymentId, idempotencyKey refund-paymentId)"]
    F --> I{"Refund succeeded or pending?"}
    I -- "Yes" --> J["Return accepted refund"]
    I -- "No" --> K["502: payment refund was not accepted"]
    E -- "canceled" --> G["Return null (already canceled)"]
    E -- "other" --> H["cancelPaymentIntent(paymentId)"]
```

## Webhook Flow

```mermaid
sequenceDiagram
    participant Stripe
    participant Controller as PaymentController
    participant Payment as PaymentService
    participant Gateway as StripePaymentGateway
    participant Order as OrderService
    participant Reservat as ReservatService
    participant Emails as EmailsService

    Stripe->>Controller: POST /payment/webhook + stripe-signature
    Controller->>Payment: webhook(req, signature)
    Payment->>Gateway: constructWebhookEvent(req.rawBody, signature)
    alt invalid signature
        Payment-->>Controller: 400 invalid stripe signature
    else valid event
        Payment->>Payment: Check metadata + numeric orderId
        alt payment_intent.canceled
            Payment->>Order: markCanceled(orderId), ignore stale 404/409
        else payment_intent.payment_failed
            Payment->>Order: markFailed(orderId), ignore stale 404/409
        else payment_intent.succeeded
            Payment->>Payment: successPaymentHandel(metadata)
            Payment->>Order: findOne(orderId, userId)
            alt already successed
                Payment-->>Stripe: 200 idempotent no-op
            else order canceled
                Payment->>Payment: cancelPayment(order.paymentId) if present
            else order expired
                Payment->>Order: markCanceled(orderId)
                Payment->>Payment: cancelPayment(order.paymentId) if present
            else valid
                Payment->>Reservat: create({ movieId, seatLabels }, userId)
                Reservat-->>Payment: reservation
                Payment->>Order: markSucceeded(orderId, reservat.id)
                alt markSucceeded fails
                    Payment->>Reservat: remove(reservat.id, userId)
                else success
                    Payment->>Emails: send success-payment email
                end
            end
        end
    end
```

## Rules and Quirks

- `POST /payment/pay` returns `{ paymentId, amount, client_secret }`; existing active payment intents are reused after metadata ownership verification.
- If an existing payment intent is already `succeeded` (e.g. webhook lost), `pay` runs idempotent success fulfillment (reservation + mark succeeded + email) before rejecting with `400: this order already payed`.
- Amount is charged in cents: `Math.round(order.total * 100)`; currency is `usd`.
- Payment creation uses idempotency key `payment-intent-${orderId}`; refund uses `refund-${paymentId}`.
- Stripe webhook is public but verifies `req.rawBody` against `STRIPE_WEBHOOK_SK`; `main.ts` enables `rawBody: true`.
- Webhook handlers ignore stale-order `404`/`409` errors for canceled/failed intents.
- Success handling is idempotent for already-successed orders; successful payment after expiry cancels the order and refunds if paid.
- Reservation creation and `markSucceeded` are compensated: if marking the order succeeded fails, the new reservation is removed.
- Metadata uses camelCase `userId` when created; success handler accepts `metadata.userId ?? metadata.userID` for legacy compatibility.
- `PaymentModule` and `OrderModule` are circular and use `forwardRef`; `PaymentGateway` is injected through the `PAYMENT_GATEWAY` token implemented by `StripePaymentGateway`.
- `StripePaymentGateway` reads `process.env.STRIPE_SK` and `process.env.STRIPE_WEBHOOK_SK` directly.
