import { useCreate, useUpdate } from "@refinedev/core";
import { movieFields, movieUpload, type Category, type Movie } from "@/api/admin";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

function localTime(iso: string) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, -1);
}

function PosterInput() {
  return (
    <div className="grid gap-2">
      <Label htmlFor="poster">Poster image</Label>
      <Input id="poster" name="poster" type="file" accept="image/*" required />
    </div>
  );
}

type MovieFormProps = { movie?: Movie; categories: Category[]; close: () => void };

export function MovieForm({ movie, categories, close }: MovieFormProps) {
  const create = useCreate();
  const update = useUpdate();
  const { isPending, error } = movie ? update.mutation : create.mutation;

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isPending) close(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{movie ? "Edit movie" : "Add movie"}</DialogTitle>
          <DialogDescription>Showtime uses your local time zone. Prices are in USD.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const params = { resource: "movies", errorNotification: false as const };
          if (movie) {
            update.mutate({ ...params, id: movie.id, values: movieFields(form) }, { onSuccess: close });
          } else {
            create.mutate({ ...params, values: movieUpload(form) }, { onSuccess: close });
          }
        }}>
          <div className="grid gap-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" required minLength={2} maxLength={32} defaultValue={movie?.title} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="discription" required minLength={2} maxLength={255}
              defaultValue={movie?.discription} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="categoryId">Category</Label>
            <Select name="categoryId" required defaultValue={movie?.category?.id.toString()}>
              <SelectTrigger id="categoryId" className="w-full">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map(({ id, name }) => (
                  <SelectItem key={id} value={String(id)}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="showtime">Showtime</Label>
            <Input id="showtime" name="showtime" type="datetime-local" step="any" required
              defaultValue={movie && localTime(movie.showtime)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="price">Price ($)</Label>
              <Input id="price" name="price" type="number" required min={0} max={99999999.99} step="0.01"
                defaultValue={movie?.price} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="rows">Rows</Label>
              <Input id="rows" name="rows" type="number" required min={1} defaultValue={movie?.rows ?? 10} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="seatsPerRow">Seats per row</Label>
              <Input id="seatsPerRow" name="seatsPerRow" type="number" required min={1}
                defaultValue={movie?.seatsPerRow ?? 10} />
            </div>
          </div>
          {!movie && <PosterInput />}
          {error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close} disabled={isPending}>Cancel</Button>
            <Button type="submit" disabled={isPending}>{isPending ? "Saving…" : "Save movie"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PosterForm({ movie, close }: { movie: Movie; close: () => void }) {
  const { mutate, mutation } = useUpdate();
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !mutation.isPending) close(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Replace poster</DialogTitle>
          <DialogDescription>{movie.title}</DialogDescription>
        </DialogHeader>
        {movie.poster && <img className="mx-auto h-48 rounded-md" src={movie.poster.url} alt="Current poster" />}
        <form className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          mutate({
            resource: "movies", id: movie.id, meta: { poster: true },
            values: new FormData(event.currentTarget), errorNotification: false,
          }, { onSuccess: close });
        }}>
          <PosterInput />
          {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close} disabled={mutation.isPending}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Uploading…" : "Replace poster"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
