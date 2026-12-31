import { useState } from "react";
import { useList, type CrudFilters } from "@refinedev/core";
import { Plus, Search } from "lucide-react";
import { Link } from "react-router";
import type { Category, Movie } from "@/api/admin";
import { DeleteButton } from "@/components/refine-ui/buttons/delete";
import { ListSkeleton } from "@/components/refine-ui/views/list-skeleton";
import { ListPagination, ListView } from "@/components/refine-ui/views/list-view";
import { QueryErrorState } from "@/components/refine-ui/views/query-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableActions, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useListPagination } from "@/hooks/use-list-pagination";
import { MovieForm, PosterForm } from "./movie-form";
import { Seats } from "./seats";

type MovieAction = { type: "create" } | { type: "edit" | "poster" | "seats"; movie: Movie };

const price = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" });

export function Movies() {
  const [action, setAction] = useState<MovieAction | null>(null);
  const pagination = useListPagination();
  const { page, pageSize } = pagination;
  const [filters, setFilters] = useState<CrudFilters>([]);
  const { query, result } = useList<Movie>({
    resource: "movies", filters, pagination: { currentPage: page, pageSize },
    queryOptions: { staleTime: 0 }, errorNotification: false,
  });
  const categories = useList<Category>({
    resource: "categories", pagination: { mode: "off" }, errorNotification: false,
  });
  const options = categories.result.data;
  const close = () => setAction(null);

  function applyFilters(next: CrudFilters) {
    pagination.setPage(1);
    setFilters(next);
  }

  return (
    <ListView>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Movies</h1>
        <Button disabled={!options.length} onClick={() => setAction({ type: "create" })}>
          <Plus /> Add movie
        </Button>
      </div>
      {categories.query.isError ? (
        <QueryErrorState message="Could not load categories." description={categories.query.error.message}
          onRetry={() => void categories.query.refetch()} />
      ) : categories.query.isSuccess && !options.length && (
        <p><Link className="underline" to="/categories">Add a category</Link> before creating a movie.</p>
      )}
      <MovieFilters categories={categories.query.isLoading ? undefined : options} apply={applyFilters} />
      {query.isLoading ? (
        <ListSkeleton label="Loading movies…" columns={["movie", "text", "text", "text", "actions"]} />
      ) : query.isError ? (
        <QueryErrorState description={query.error.message} onRetry={() => void query.refetch()} />
      ) : !result.data.length ? (
        <p>{page > 1 ? "No movies left on this page." : filters.length ? "No matching movies." : "No movies yet."}</p>
      ) : (
        <Table mobileCards>
          <TableHeader>
            <TableRow>
              <TableHead>Movie</TableHead>
              <TableHead>Showtime</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Reserved</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.data.map((movie) => (
              <TableRow key={movie.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    {movie.poster && <img className="h-16 w-12 shrink-0 rounded-md object-cover" alt=""
                      src={movie.poster.lowUrl || movie.poster.url} />}
                    <div>
                      <p className="font-medium">{movie.title}</p>
                      <p className="text-muted-foreground">{movie.category?.name ?? "Uncategorized"}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell mobileLabel="Showtime">{new Date(movie.showtime).toLocaleString()}</TableCell>
                <TableCell mobileLabel="Price">{price.format(movie.price)}</TableCell>
                <TableCell mobileLabel="Reserved">
                  <Button size="sm" variant="link" onClick={() => setAction({ type: "seats", movie })}>
                    {movie.reservs} / {movie.seats} seats
                  </Button>
                </TableCell>
                <TableActions>
                  <Button size="sm" variant="outline" disabled={!options.length}
                    onClick={() => setAction({ type: "edit", movie })}>Edit</Button>
                  <Button size="sm" variant="outline" onClick={() => setAction({ type: "poster", movie })}>Poster</Button>
                  <DeleteButton size="sm" resource="movies" recordItemId={movie.id} />
                </TableActions>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <ListPagination {...pagination} total={result.total} isFetching={query.isFetching} />
      {(action?.type === "create" || action?.type === "edit") && (
        <MovieForm movie={action.type === "edit" ? action.movie : undefined} categories={options} close={close} />
      )}
      {action?.type === "poster" && <PosterForm movie={action.movie} close={close} />}
      {action?.type === "seats" && <Seats movie={action.movie} close={close} />}
    </ListView>
  );
}

function MovieFilters({ categories, apply }: { categories?: Category[]; apply: (filters: CrudFilters) => void }) {
  const [categoryId, setCategoryId] = useState("all");
  const [from, setFrom] = useState("");
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const category = categories?.find(({ id }) => String(id) === categoryId);
      if (category) form.set("category", category.name);
      const filters: CrudFilters = [];
      for (const [field, value] of form) {
        if (typeof value !== "string" || !value.trim()) continue;
        const date = field === "betweenTime" || field === "showTime";
        filters.push({ field, operator: field === "name" ? "contains" : "eq",
          value: date ? new Date(value).toISOString() : value.trim() });
      }
      apply(filters);
    }} onReset={() => { setCategoryId("all"); setFrom(""); apply([]); }}>
      <div className="grid gap-2">
        <Label htmlFor="movie-search">Title</Label>
        <Input type="search" name="name" id="movie-search" placeholder="Search movies" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="movie-category">Category</Label>
        {categories ? (
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger id="movie-category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map(({ id, name }) => (
                <SelectItem key={id} value={String(id)}>{name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Skeleton className="h-9 w-36" role="status" aria-label="Loading categories" />
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="movie-from">From</Label>
        <Input id="movie-from" name="betweenTime" type="datetime-local" onChange={(event) => setFrom(event.target.value)} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="movie-until">Until (from now by default)</Label>
        <Input id="movie-until" name="showTime" type="datetime-local" min={from} />
      </div>
      <Button type="submit"><Search /> Search</Button>
      <Button type="reset" variant="outline">Reset</Button>
    </form>
  );
}
