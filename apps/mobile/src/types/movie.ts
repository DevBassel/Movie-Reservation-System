export type MovieCategory = {
  id: number;
  name: string;
};

export type MoviePoster = {
  id: number;
  url: string;
  lowUrl?: string | null;
  format?: string;
};

export type Movie = {
  id: number;
  title: string;
  slug: string;
  discription: string;
  poster?: MoviePoster | null;
  showtime: string;
  rows: number;
  seatsPerRow: number;
  seats: number;
  price: number;
  reservs: number;
  createdAt: string;
  category?: MovieCategory | null;
};

export type PaginatedMovies = {
  data: Movie[];
  total: number;
  pages: number;
  page: number;
  limit: number;
};
