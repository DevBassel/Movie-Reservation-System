import { useState } from "react";
import { useList, type CrudFilters } from "@refinedev/core";
import { Plus, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import type { Category, Movie } from "@/api/admin";
import { DeleteButton } from "@/components/refine-ui/buttons/delete";
import { ListView } from "@/components/refine-ui/views/list-view";
import { QueryErrorState } from "@/components/refine-ui/views/query-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MovieForm, PosterForm } from "./movie-form";
import { Seats } from "./seats";

type MovieAction = { type: "create" } | { type: "edit" | "poster" | "seats"; movie: Movie };

const price = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" });

function positiveInt(value: string | null, fallback: number) {
  const number = Number(value);
  return value && /^\d+$/.test(value) && Number.isSafeInteger(number) && number > 0 ? number : fallback;
}

export function Movies() {
  const [action, setAction] = useState<MovieAction | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const page = positiveInt(searchParams.get("page"), 1);
  const pageSize = Math.min(20, Math.max(10, positiveInt(searchParams.get("limit"), 10)));
  const [filters, setFilters] = useState<CrudFilters>([]);
  const { query, result } = useList<Movie>({
    resource: "movies", filters, pagination: { currentPage: page, pageSize },
    queryOptions: { staleTime: 0 }, errorNotification: false,
  });
  const categories = useList<Category>({
    resource: "categories", pagination: { mode: "off" }, errorNotification: false,
  });
  const options = categories.result.data;
  const pages = Math.max(1, Math.ceil((result.total ?? 0) / pageSize));
  const close = () => setAction(null);

  function setPage(next: number) {
    if (next === page) return;
    const params = new URLSearchParams(searchParams);
    params.set("page", String(next));
    setSearchParams(params);
  }

  function applyFilters(next: CrudFilters) {
    setPage(1);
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
      <MovieFilters categories={options} apply={applyFilters} />
      {query.isLoading ? <p role="status">Loading movies…</p> : query.isError ? (
        <QueryErrorState description={query.error.message} onRetry={() => void query.refetch()} />
      ) : !result.data.length ? (
        <p>{page > 1 ? "No movies left on this page." : filters.length ? "No matching movies." : "No movies yet."}</p>
      ) : (
        <Table>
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
                    {movie.poster && <img className="h-16 w-12 rounded-md object-cover" alt=""
                      src={movie.poster.lowUrl || movie.poster.url} />}
                    <div>
                      <p className="font-medium">{movie.title}</p>
                      <p className="text-muted-foreground">{movie.category?.name ?? "Uncategorized"}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{new Date(movie.showtime).toLocaleString()}</TableCell>
                <TableCell>{price.format(movie.price)}</TableCell>
                <TableCell>
                  <Button size="sm" variant="link" onClick={() => setAction({ type: "seats", movie })}>
                    {movie.reservs} / {movie.seats} seats
                  </Button>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="outline" disabled={!options.length}
                      onClick={() => setAction({ type: "edit", movie })}>Edit</Button>
                    <Button size="sm" variant="outline" onClick={() => setAction({ type: "poster", movie })}>Poster</Button>
                    <DeleteButton size="sm" resource="movies" recordItemId={movie.id} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {(page > 1 || pages > 1) && (
        <div className="flex items-center justify-end gap-3">
          <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span className="text-sm">Page {page}{page <= pages && ` of ${pages}`}</span>
          <Button size="sm" variant="outline" disabled={page >= pages || query.isFetching}
            onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      {(action?.type === "create" || action?.type === "edit") && (
        <MovieForm movie={action.type === "edit" ? action.movie : undefined} categories={options} close={close} />
      )}
      {action?.type === "poster" && <PosterForm movie={action.movie} close={close} />}
      {action?.type === "seats" && <Seats movie={action.movie} close={close} />}
    </ListView>
  );
}

function MovieFilters({ categories, apply }: { categories: Category[]; apply: (filters: CrudFilters) => void }) {
  const [from, setFrom] = useState("");
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const filters: CrudFilters = [];
      for (const [field, value] of form) {
        if (typeof value !== "string" || !value.trim()) continue;
        const date = field === "betweenTime" || field === "showTime";
        filters.push({ field, operator: field === "name" ? "contains" : "eq",
          value: date ? new Date(value).toISOString() : value.trim() });
      }
      apply(filters);
    }} onReset={() => { setFrom(""); apply([]); }}>
      <div className="grid gap-2">
        <Label htmlFor="movie-search">Title</Label>
        <Input type="search" name="name" id="movie-search" placeholder="Search movies" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="movie-category">Category</Label>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" name="category" id="movie-category">
          <option value="">All categories</option>
          {categories.map(({ id, name }) => <option key={id} value={name}>{name}</option>)}
        </select>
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
