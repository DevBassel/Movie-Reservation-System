# Emails Module Workflow

## Purpose

Global email delivery service with Handlebars HTML templates for user, order, payment, and reminder notifications.

## Endpoints

No controller or HTTP endpoints. `EmailsModule` is `@Global()` and exports `EmailsService`.

## Transporter Setup

```mermaid
flowchart TD
    A["EmailsModule boot"] --> B["ConfigService.getOrThrow('email')"]
    B --> C["Nodemailer.createTransport"]
    C --> D["host, port, secure from SMTP_* / email config"]
    D --> E{"SMTP user and password present?"}
    E -- "Yes" --> F["auth: { user, pass }"]
    E -- "No" --> G["No auth configured"]
    F --> H["Transporter ready"]
    G --> H
```

## Send Email Flow

```mermaid
sequenceDiagram
    participant Producer as Producer Service
    participant Emails as EmailsService
    participant Template as Template Renderer
    participant SMTP as Nodemailer SMTP

    Producer->>Template: Render template function e.g. JoinUserTemp(data)
    Template->>Template: Load/cache view + layout .hbs and compile
    Template-->>Producer: HTML string
    Producer->>Emails: sendEmail({ to, subject, html })
    Emails->>SMTP: transporter.sendMail({ from, to, subject, html }, callback)
    Emails-->>Producer: Return immediately (fire-and-forget)
    SMTP-->>Emails: Callback err/info, logged to console
```

## Template and Producer Map

```mermaid
flowchart LR
    subgraph Producers["Calling modules"]
        U["UsersService.create"]
        O["OrderService.create"]
        P["PaymentService.successPaymentHandel"]
        S["SchedulingService hourly job"]
    end

    subgraph Exports["templates/index.ts"]
        J["JoinUserTemp -> join-user.hbs"]
        C["createOrderTemp -> create-order.hbs"]
        SP["SucccessPaymentTemp -> success-payment.hbs"]
        N["NotifyReservatTemp -> notify-reservat.hbs"]
    end

    subgraph Layout["Shared template system"]
        L["layout.hbs"]
        R["renderEmailTemplate()"]
        H["formatDateTime helper Africa/Cairo"]
    end

    U --> J --> R
    O --> C --> R
    P --> SP --> R
    S --> N --> R
    R --> L
    R --> H
    R --> E["EmailsService.sendEmail"]
```

## Rules

- `sendEmail` is fire-and-forget: it does not await delivery and logs callback errors/info via `console.log`.
- `ConfigService` provides SMTP host/port/secure/user/password from the grouped `email` config.
- Templates are plain Handlebars `.hbs` files under `src/modules/emails/templates/views` and `layouts/layout.hbs`; compiled templates are cached in a `Map`.
- `formatDateTime` renders dates in `Africa/Cairo` timezone with medium date and short time.
- Template exports are intentionally named with existing typos: `SucccessPaymentTemp`, and `notify-reservat.templete.ts` file name.
- Email failures do not fail the calling request.
