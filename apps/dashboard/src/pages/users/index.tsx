import { useState } from "react";
import { useGetIdentity, useList, useOne, useUpdate } from "@refinedev/core";
import type { Profile } from "@/api/auth.api";
import { DeleteButton } from "@/components/refine-ui/buttons/delete";
import { DetailRow } from "@/components/refine-ui/views/detail-row";
import { ListSkeleton } from "@/components/refine-ui/views/list-skeleton";
import { ListView } from "@/components/refine-ui/views/list-view";
import { QueryErrorState } from "@/components/refine-ui/views/query-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableActions, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function Users() {
  const { data: identity } = useGetIdentity<Profile>();
  const { query, result } = useList<Profile>({
    resource: "users",
    pagination: { mode: "off" },
    errorNotification: false,
  });
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <ListView>
      <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
      {query.isLoading ? (
        <ListSkeleton label="Loading users…" columns={["text", "text", "badge", "actions"]} />
      ) : query.isError ? (
        <QueryErrorState description={query.error.message} onRetry={() => void query.refetch()} />
      ) : !result.data.length ? <p>No users found.</p> : (
        <Table mobileCards>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.data.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.name}{identity?.id === user.id && " (you)"}</TableCell>
                <TableCell mobileLabel="Email">{user.email}</TableCell>
                <TableCell mobileLabel="Role">
                  <Badge variant={user.role === "admin" ? "default" : "secondary"}>{user.role}</Badge>
                </TableCell>
                <TableActions>
                  <Button size="sm" variant="outline" onClick={() => setSelected(user.id)}>Profile</Button>
                  {identity && identity.id !== user.id && (
                    <DeleteButton size="sm" resource="users" recordItemId={user.id} />
                  )}
                </TableActions>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {selected !== null && (
        <UserProfile id={selected} canChangeRole={!!identity && identity.id !== selected} close={() => setSelected(null)} />
      )}
    </ListView>
  );
}

function UserProfile({ id, canChangeRole, close }: { id: number; canChangeRole: boolean; close: () => void }) {
  const { query, result: user } = useOne<Profile>({
    resource: "users", id, errorNotification: false, queryOptions: { staleTime: 0 },
  });
  const { mutate, mutation } = useUpdate();
  const action = user?.role === "admin" ? "Remove admin access" : "Grant admin access";

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !mutation.isPending) close(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>User profile</DialogTitle>
          <DialogDescription>Account #{id}</DialogDescription>
        </DialogHeader>
        {query.isError ? (
          <QueryErrorState description={query.error.message} onRetry={() => void query.refetch()} />
        ) : !user ? (
          <div role="status">
            <span className="sr-only">Loading profile…</span>
            {["w-1/2", "w-3/4", "w-16"].map((width) => (
              <div key={width} className="grid gap-1 py-2">
                <Skeleton className="h-4 w-12" />
                <Skeleton className={`h-5 ${width}`} />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div>
              <DetailRow label="Name" value={user.name} />
              <DetailRow label="Email" value={user.email} />
              <DetailRow label="Role" value={user.role} />
            </div>
            {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
            {canChangeRole && (
              <DialogFooter>
                <Button disabled={query.isFetching || mutation.isPending} onClick={() => {
                  if (!window.confirm(`${action} for ${user.email}?`)) return;
                  mutate({
                    resource: "users", id, values: { role: user.role === "admin" ? "user" : "admin" },
                    errorNotification: false,
                  }, { onSuccess: close });
                }}>{action}</Button>
              </DialogFooter>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
