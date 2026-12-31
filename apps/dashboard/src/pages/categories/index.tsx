import { useState } from "react";
import { useCreate, useList, useUpdate } from "@refinedev/core";
import { Plus } from "lucide-react";
import type { Category } from "@/api/admin";
import { DeleteButton } from "@/components/refine-ui/buttons/delete";
import { ListSkeleton } from "@/components/refine-ui/views/list-skeleton";
import { ListView } from "@/components/refine-ui/views/list-view";
import { QueryErrorState } from "@/components/refine-ui/views/query-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableActions, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function Categories() {
  const { query, result } = useList<Category>({
    resource: "categories",
    pagination: { mode: "off" },
    errorNotification: false,
  });
  const [editing, setEditing] = useState<Category | "new" | null>(null);

  return (
    <ListView>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <Button onClick={() => setEditing("new")}><Plus /> Add category</Button>
      </div>
      {query.isLoading ? (
        <ListSkeleton label="Loading categories…" columns={["text", "text", "actions"]} />
      ) : query.isError ? (
        <QueryErrorState description={query.error.message} onRetry={() => void query.refetch()} />
      ) : !result.data.length ? <p>No categories yet. Add one to start creating movies.</p> : (
        <Table mobileCards>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.data.map((category) => (
              <TableRow key={category.id}>
                <TableCell className="font-medium">{category.name}</TableCell>
                <TableCell mobileLabel="Slug">{category.slug}</TableCell>
                <TableActions>
                  <Button size="sm" variant="outline" onClick={() => setEditing(category)}>Edit</Button>
                  <DeleteButton size="sm" resource="categories" recordItemId={category.id} />
                </TableActions>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {editing && <CategoryForm category={editing === "new" ? undefined : editing} close={() => setEditing(null)} />}
    </ListView>
  );
}

function CategoryForm({ category, close }: { category?: Category; close: () => void }) {
  const [name, setName] = useState(category?.name ?? "");
  const create = useCreate();
  const update = useUpdate();
  const { isPending, error } = category ? update.mutation : create.mutation;

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isPending) close(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? "Edit category" : "Add category"}</DialogTitle>
          <DialogDescription>The API generates the slug from the category name.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          const params = { resource: "categories", values: { name: name.trim() }, errorNotification: false as const };
          if (category) update.mutate({ ...params, id: category.id }, { onSuccess: close });
          else create.mutate(params, { onSuccess: close });
        }}>
          <Label htmlFor="category-name">Name</Label>
          <Input id="category-name" required value={name} onChange={(event) => setName(event.target.value)} />
          {error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={isPending} onClick={close}>Cancel</Button>
            <Button type="submit" disabled={isPending || !name.trim()}>Save category</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
