import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Column = "text" | "details" | "movie" | "badge" | "actions";

function CellSkeleton({ column }: { column: Column }) {
  if (column === "actions") {
    return (
      <div className="flex justify-end gap-2">
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-16" />
      </div>
    );
  }
  if (column === "badge") return <Skeleton className="h-5 w-16 rounded-full" />;
  if (column === "text") return <Skeleton className="h-4 w-3/4 max-w-40" />;
  return (
    <div className="flex items-center gap-3">
      {column === "movie" && <Skeleton className="h-16 w-12 shrink-0" />}
      <div className="grid flex-1 gap-2">
        <Skeleton className="h-4 w-3/4 max-w-40" />
        <Skeleton className="h-3 w-1/2 max-w-32" />
      </div>
    </div>
  );
}

export function ListSkeleton({ label, columns }: { label: string; columns: Column[] }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <Table mobileCards aria-hidden="true">
        <TableHeader>
          <TableRow>
            {columns.map((column, index) => (
              <TableHead key={index}>
                <Skeleton className={column === "actions" ? "ml-auto h-4 w-16" : "h-4 w-16"} />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 5 }, (_, row) => (
            <TableRow key={row}>
              {columns.map((column, index) => (
                <TableCell key={index} data-actions={column === "actions" ? "" : undefined}>
                  <CellSkeleton column={column} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
