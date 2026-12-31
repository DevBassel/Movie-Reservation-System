import * as React from "react";

import { cn } from "@/lib/utils";

const mobileCardStyles = `
  .mobile-cards { display: block; }
  .mobile-cards > thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .mobile-cards > tbody {
    display: grid;
    gap: 1rem;
  }
  .mobile-cards > tbody > tr {
    display: grid;
    min-width: 0;
    gap: .75rem;
    padding: 1rem;
    background: var(--card);
    color: var(--card-foreground);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }
  .mobile-cards td {
    display: block;
    min-width: 0;
    max-width: none;
    padding: 0;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .mobile-cards td:first-child {
    padding-bottom: .75rem;
    border-bottom: 1px solid var(--border);
  }
  .mobile-cards td[data-field] {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: baseline;
    gap: 1rem;
    text-align: right;
  }
  .mobile-cards [data-field] > span {
    display: block;
    color: var(--muted-foreground);
  }
  .mobile-cards td[data-actions] {
    padding-top: .75rem;
    border-top: 1px solid var(--border);
  }
  .mobile-cards [data-actions] > div { flex-wrap: wrap; }
  .mobile-cards button { min-height: 2.5rem; }
`;

type TableProps = React.ComponentProps<"table"> & { mobileCards?: boolean };

function Table({ className, mobileCards, ...props }: TableProps) {
  return (
    <div
      data-slot="table-container"
      className="relative w-full overflow-x-auto"
    >
      {mobileCards && <style media="(width < 768px)">{mobileCardStyles}</style>}
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", mobileCards && "mobile-cards", className)}
        {...props}
      />
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  );
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "bg-muted/50 border-t font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "hover:bg-muted/50 data-[state=selected]:bg-muted border-b transition-colors",
        className
      )}
      {...props}
    />
  );
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "text-foreground h-10 px-2 text-left align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        className
      )}
      {...props}
    />
  );
}

type TableCellProps = React.ComponentProps<"td"> & { mobileLabel?: string };

function TableCell({ className, mobileLabel, children, ...props }: TableCellProps) {
  return (
    <td
      data-slot="table-cell"
      data-field={mobileLabel}
      className={cn(
        "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        className
      )}
      {...props}
    >
      {mobileLabel ? (
        <>
          <span className="hidden" aria-hidden="true">{mobileLabel}</span>
          <div>{children}</div>
        </>
      ) : children}
    </td>
  );
}

function TableActions({ children }: React.PropsWithChildren) {
  return (
    <TableCell data-actions="">
      <div className="flex justify-end gap-2">{children}</div>
    </TableCell>
  );
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("text-muted-foreground mt-4 text-sm", className)}
      {...props}
    />
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableActions,
  TableCaption,
};
