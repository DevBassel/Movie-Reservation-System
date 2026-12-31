import { useList } from "@refinedev/core";
import { RefreshCw } from "lucide-react";
import type { Reservation } from "@/api/admin";
import { ListSkeleton } from "@/components/refine-ui/views/list-skeleton";
import { ListPagination, ListView } from "@/components/refine-ui/views/list-view";
import { QueryErrorState } from "@/components/refine-ui/views/query-state";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useListPagination } from "@/hooks/use-list-pagination";

export function Reservations() {
  const pagination = useListPagination();
  const { query, result } = useList<Reservation>({
    resource: "reservations",
    pagination: { currentPage: pagination.page, pageSize: pagination.pageSize },
    queryOptions: { staleTime: 0 },
    errorNotification: false,
  });

  return (
    <ListView>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Reservations</h1>
        <Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>
          <RefreshCw className={query.isFetching ? "animate-spin" : ""} /> Refresh
        </Button>
      </div>
      {query.isLoading ? (
        <ListSkeleton label="Loading reservations…" columns={["details", "details", "text", "text", "details"]} />
      ) : query.isError ? (
        <QueryErrorState message="Could not load reservations." description={query.error.message}
          onRetry={() => void query.refetch()} />
      ) : !result.data.length ? (
        <p>{pagination.page > 1 ? "No reservations on this page." : "No reservations yet."}</p>
      ) : (
        <Table mobileCards aria-label="Reservations">
          <TableHeader>
            <TableRow>
              <TableHead>Reservation</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Movie</TableHead>
              <TableHead>Showtime</TableHead>
              <TableHead>Seats</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.data.map((reservation) => (
              <TableRow key={reservation.id}>
                <TableCell>
                  <p className="font-medium">#{reservation.id}</p>
                  <p className="text-muted-foreground">Booked {new Date(reservation.createdAt).toLocaleString()}</p>
                </TableCell>
                <TableCell mobileLabel="Customer">
                  <p>{reservation.user?.name ?? `User #${reservation.userId}`}</p>
                  <p className="text-muted-foreground">{reservation.user?.email}</p>
                </TableCell>
                <TableCell mobileLabel="Movie">{reservation.movie?.title ?? `Movie #${reservation.movieId}`}</TableCell>
                <TableCell mobileLabel="Showtime">{reservation.movie ? new Date(reservation.movie.showtime).toLocaleString() : "—"}</TableCell>
                <TableCell mobileLabel="Seats" className="max-w-60 whitespace-normal">
                  <p>{reservation.seats} {reservation.seats === 1 ? "seat" : "seats"}</p>
                  <p className="text-muted-foreground">{reservation.seatLabels.join(", ") || "—"}</p>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <ListPagination {...pagination} total={result.total} isFetching={query.isFetching} />
    </ListView>
  );
}
