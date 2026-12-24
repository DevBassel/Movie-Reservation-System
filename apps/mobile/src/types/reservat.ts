import type { Paginated } from './pagination';

export type ReservatPoster = {
  url?: string | null;
  lowUrl?: string | null;
};

export type ReservatMovie = {
  id: number;
  title: string;
  slug: string;
  showtime: string;
  poster?: ReservatPoster | null;
};

export type Reservat = {
  id: number;
  seats: number;
  seatLabels: string[];
  createdAt: string;
  movie?: ReservatMovie | null;
};

export type PaginatedReservats = Paginated<Reservat>;
