import { useOne } from "@refinedev/core";
import type { Movie, SeatMap } from "@/api/admin";
import { QueryErrorState } from "@/components/refine-ui/views/query-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

function rowName(row: number) {
  let name = "";
  for (let n = row + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCharCode(65 + (n - 1) % 26) + name;
  }
  return name;
}

function SeatGridSkeleton({ movie }: { movie: Movie }) {
  return (
    <div role="status" className="grid min-w-0 gap-4">
      <span className="sr-only">Loading seats…</span>
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-24 rounded-full" />
      </div>
      <div className="min-w-0 overflow-hidden">
        {Array.from({ length: Math.min(movie.rows, 10) }, (_, row) => (
          <div key={row} className="flex gap-2 py-1">
            {Array.from({ length: Math.min(movie.seatsPerRow, 13) }, (_, seat) => (
              <Skeleton key={seat} className="h-5 w-12 shrink-0 rounded-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function SeatGrid({ map }: { map: SeatMap }) {
  const reserved = new Set(map.reservedSeats);
  const pending = new Set(map.pendingSeats);
  const capacity = map.rows * map.seatsPerRow;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">Available: {capacity - reserved.size - pending.size}</Badge>
        <Badge variant="default">Pending: {pending.size}</Badge>
        <Badge variant="destructive">Reserved: {reserved.size}</Badge>
      </div>
      <div className="min-w-0 overflow-auto">
        {Array.from({ length: map.rows }, (_, row) => {
          const name = rowName(row);
          return (
            <div className="flex gap-2 py-1" key={name}>
              {Array.from({ length: map.seatsPerRow }, (_, index) => {
                const label = `${name}${index + 1}`;
                const status = reserved.has(label) ? "Reserved" : pending.has(label) ? "Pending" : "Available";
                return (
                  <Badge key={label} className="min-w-12" title={`${label}: ${status}`}
                    variant={status === "Reserved" ? "destructive" : status === "Pending" ? "default" : "outline"}>
                    {label}<span className="sr-only">: {status}</span>
                  </Badge>
                );
              })}
            </div>
          );
        })}
      </div>
    </>
  );
}

export function Seats({ movie, close }: { movie: Movie; close: () => void }) {
  const { result, query } = useOne<SeatMap>({
    resource: "movies", id: movie.id, meta: { seats: true },
    errorNotification: false, queryOptions: { staleTime: 0 },
  });
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Seat map</DialogTitle>
          <DialogDescription>{movie.title} · {new Date(movie.showtime).toLocaleString()}</DialogDescription>
        </DialogHeader>
        {query.isError ? (
          <QueryErrorState description={query.error.message} onRetry={() => void query.refetch()} />
        ) : result ? <SeatGrid map={result} /> : <SeatGridSkeleton movie={movie} />}
        <DialogFooter>
          <Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>Refresh seats</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
