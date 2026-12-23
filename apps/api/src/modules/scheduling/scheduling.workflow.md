# Scheduling Module Workflow

## Purpose

Hourly reminder job that emails users whose reserved movie starts within the next hour (Cairo time).

## Endpoints

No controller or HTTP endpoints. Job starts on `SchedulingModule.onModuleInit()`.

## Startup and Hourly Flow

```mermaid
flowchart TD
    A["SchedulingModule.onModuleInit"] --> B["SchedulingService.commingMovie()"]
    B --> C["schedule.scheduleJob('00 * * * *', job)"]
    C --> D["Wait for next hour boundary"]
    D --> E["Job tick"]
    E --> F["currentDate = Cairo local wall time as UTC Date"]
    F --> G["showtime = currentDate + 1 hour"]
    G --> H["ReservatService.findAllOfUssers(showtime, currentDate)"]
    H --> I["Query reservats with movie.showtime BETWEEN currentDate AND showtime"]
    I --> J["Join movie, poster, user and map public poster URLs"]
    J --> K["For each reservat"]
    K --> L["EmailsService.sendEmail to reservat.user.email"]
    L --> M["Template NotifyReservatTemp(reservat)"]
    M --> N["Fire-and-forget SMTP send; log user name"]
    N --> O{"More reservations?"}
    O -- "Yes" --> K
    O -- "No" --> D
```

## Reminder Sequence

```mermaid
sequenceDiagram
    participant Cron as node-schedule
    participant Scheduling as SchedulingService
    participant Reservat as ReservatService
    participant DB as PostgreSQL
    participant Emails as EmailsService

    Cron->>Scheduling: Tick at minute 00 every hour
    Scheduling->>Scheduling: Build Cairo-based currentDate and showtime +1h
    Scheduling->>Reservat: findAllOfUssers(showtime, currentDate)
    Reservat->>DB: Query reservats join movie/user/poster where showtime in range
    DB-->>Reservat: reservation rows
    Reservat-->>Scheduling: reservations with public poster URLs
    loop each reservation
        Scheduling->>Emails: sendEmail(NotifyReservatTemp)
    end
```

## Rules

- Cron expression: `00 * * * *` (minute 0 of every hour).
- Time window uses `Africa/Cairo` timezone conversion in `getUtcDate`, comparing `movie.showtime` between now and now + 1 hour.
- One email is sent per reservation row, to `reservat.user.email` with subject `remimber a movie show time`.
- `SchedulingModule` imports `ReservatModule`; `EmailsModule` is global.
- The job is registered whenever the module initializes, including tests that import `SchedulingModule`.
- Unlike `OrderExpiryService`, `SchedulingModule` has no `OnModuleDestroy` cleanup for its scheduled job.
- Errors in reservation lookup are not caught inside the scheduled callback.
