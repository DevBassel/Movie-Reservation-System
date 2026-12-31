import { useState } from "react";
import { useInvalidate, useList, useUpdate } from "@refinedev/core";
import { RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router";
import type { Order } from "@/api/admin";
import { DetailRow } from "@/components/refine-ui/views/detail-row";
import { ListSkeleton } from "@/components/refine-ui/views/list-skeleton";
import { ListPagination, ListView } from "@/components/refine-ui/views/list-view";
import { QueryErrorState } from "@/components/refine-ui/views/query-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableActions, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useListPagination } from "@/hooks/use-list-pagination";

const price = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" });
const statuses = {
  pending: { label: "Pending", variant: "secondary" },
  successed: { label: "Paid", variant: "default" },
  failed: { label: "Failed", variant: "destructive" },
  canceled: { label: "Canceled", variant: "outline" },
} as const satisfies Record<Order["status"], { label: string; variant: string }>;

export function Orders() {
  const [canceling, setCanceling] = useState<Order | null>(null);
  const pagination = useListPagination();
  const [params, setParams] = useSearchParams();
  const requestedStatus = params.get("status") ?? "";
  const status = Object.hasOwn(statuses, requestedStatus) ? requestedStatus : "";
  const { query, result } = useList<Order>({
    resource: "orders",
    pagination: { currentPage: pagination.page, pageSize: pagination.pageSize },
    filters: status ? [{ field: "status", operator: "eq", value: status }] : [],
    queryOptions: { staleTime: 0 },
    errorNotification: false,
  });

  function filterByStatus(value: string) {
    const next = new URLSearchParams(params);
    next.delete("page");
    if (value !== "all") next.set("status", value);
    else next.delete("status");
    setParams(next);
  }

  return (
    <ListView>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
        <Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>
          <RefreshCw className={query.isFetching ? "animate-spin" : ""} /> Refresh
        </Button>
      </div>
      <div className="flex items-center gap-3">
        <Label htmlFor="order-status">Status</Label>
        <Select value={status || "all"} onValueChange={filterByStatus}>
          <SelectTrigger id="order-status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {Object.entries(statuses).map(([value, { label }]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {query.isLoading ? (
        <ListSkeleton label="Loading orders…" columns={["details", "details", "details", "text", "text", "badge", "actions"]} />
      ) : query.isError ? (
        <QueryErrorState message="Could not load orders." description={query.error.message}
          onRetry={() => void query.refetch()} />
      ) : !result.data.length ? (
        <p>{pagination.page > 1 ? "No orders on this page." : status ? "No matching orders." : "No orders yet."}</p>
      ) : (
        <Table mobileCards>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Movie</TableHead>
              <TableHead>Seats</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.data.map((order) => (
              <TableRow key={order.id}>
                <TableCell>
                  <p className="font-medium">#{order.id}</p>
                  <p className="text-muted-foreground">{new Date(order.createdAt).toLocaleString()}</p>
                </TableCell>
                <TableCell mobileLabel="Customer">
                  <p>{order.user?.name ?? `User #${order.userId}`}</p>
                  <p className="text-muted-foreground">{order.user?.email}</p>
                </TableCell>
                <TableCell mobileLabel="Movie">
                  <p>{order.movie?.title ?? `Movie #${order.movieId}`}</p>
                  {order.movie && <p className="text-muted-foreground">{new Date(order.movie.showtime).toLocaleString()}</p>}
                </TableCell>
                <TableCell mobileLabel="Seats">{order.seats}</TableCell>
                <TableCell mobileLabel="Total">{price.format(order.total)}</TableCell>
                <TableCell mobileLabel="Status">
                  <Badge variant={statuses[order.status].variant}>{statuses[order.status].label}</Badge>
                </TableCell>
                <TableActions>
                  <OrderDetails order={order} />
                  {order.status !== "canceled" && (
                    <Button size="sm" variant="destructive" aria-label={`Cancel order #${order.id}`}
                      onClick={() => setCanceling(order)}>Cancel</Button>
                  )}
                </TableActions>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <ListPagination {...pagination} total={result.total} isFetching={query.isFetching} />
      {canceling && <CancelOrder order={canceling} close={() => setCanceling(null)} />}
    </ListView>
  );
}

function CancelOrder({ order, close }: { order: Order; close: () => void }) {
  const { mutate, mutation } = useUpdate();
  const invalidate = useInvalidate();

  function cancel() {
    mutate({
      resource: "orders", id: order.id, values: {}, meta: { cancel: true },
      successNotification: { type: "success", message: `Order #${order.id} canceled.` },
      errorNotification: false,
    }, {
      onSuccess: () => {
        void invalidate({ resource: "movies", invalidates: ["all"] });
        void invalidate({ resource: "reservations", invalidates: ["list"] });
        close();
      },
    });
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !mutation.isPending) close(); }}>
      <DialogContent showCloseButton={!mutation.isPending}>
        <DialogHeader>
          <DialogTitle>Cancel order #{order.id}?</DialogTitle>
          <DialogDescription>
            This releases the seats for {order.movie?.title ?? `movie #${order.movieId}`} booked by{" "}
            {order.user?.email ?? `user #${order.userId}`}. If payment was collected, a full refund of{" "}
            {price.format(order.total)} will be requested. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
        <DialogFooter>
          <Button variant="outline" disabled={mutation.isPending} onClick={close}>Keep order</Button>
          <Button variant="destructive" disabled={mutation.isPending} onClick={cancel}>
            {mutation.isPending ? "Canceling…" : "Cancel order"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function OrderDetails({ order }: { order: Order }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" aria-label={`Details for order #${order.id}`}>Details</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Order #{order.id}</DialogTitle>
          <DialogDescription>Placed {new Date(order.createdAt).toLocaleString()}</DialogDescription>
        </DialogHeader>
        <div>
          <DetailRow label="Customer" value={order.user ? `${order.user.name} (${order.user.email})` : `User #${order.userId}`} />
          <DetailRow label="Movie" value={order.movie?.title ?? `Movie #${order.movieId}`} />
          {order.movie && <DetailRow label="Showtime" value={new Date(order.movie.showtime).toLocaleString()} />}
          <DetailRow label={`Seats (${order.seats})`} value={order.seatLabels.join(", ") || "—"} />
          <div className="grid grid-cols-2 gap-3">
            <DetailRow label="Total" value={price.format(order.total)} />
            <DetailRow label="Status" value={statuses[order.status].label} />
          </div>
          <DetailRow label="Payment deadline" value={order.expiresAt ? new Date(order.expiresAt).toLocaleString() : "—"} />
          <DetailRow label="Payment ID" value={order.paymentId || "—"} />
          <DetailRow label="Reservation ID" value={order.reservatId ?? "—"} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
