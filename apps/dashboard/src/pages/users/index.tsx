import { useState } from "react";
import { useGetIdentity, useList, useOne, useUpdate } from "@refinedev/core";
import type { Profile } from "@/api/auth.api";
import { DeleteButton } from "@/components/refine-ui/buttons/delete";
import { DetailRow } from "@/components/refine-ui/views/detail-row";
import { ListView } from "@/components/refine-ui/views/list-view";
import { QueryErrorState } from "@/components/refine-ui/views/query-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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
      {query.isLoading ? <p role="status">Loading users…</p> : query.isError ? (
        <QueryErrorState description={query.error.message} onRetry={() => void query.refetch()} />
      ) : !result.data.length ? <p>No users found.</p> : (
        <Table>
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
                <TableCell>{user.email}</TableCell>
                <TableCell><Badge variant={user.role === "admin" ? "default" : "secondary"}>{user.role}</Badge></TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => setSelected(user.id)}>Profile</Button>
                    {identity && identity.id !== user.id && (
                      <DeleteButton size="sm" resource="users" recordItemId={user.id} />
                    )}
                  </div>
                </TableCell>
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
        ) : !user ? <p role="status">Loading profile…</p> : (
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
