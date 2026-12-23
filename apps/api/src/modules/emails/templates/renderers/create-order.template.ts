import { Movie } from 'src/modules/movies/entities/movie.entity';
import { renderEmailTemplate } from './email-renderer';

export const createOrderTemp = (
  id: string | number,
  movie: Movie,
  name: string,
  seatLabels: string[] = [],
  expiresAt?: Date | null,
) =>
  renderEmailTemplate('create-order', {
    title: 'Complete your movie order',
    preheader: `${movie.title} is waiting in your order.`,
    id,
    name,
    movieTitle: movie.title,
    discription: movie.discription,
    posterUrl: movie.poster?.url,
    showtime: movie.showtime,
    price: movie.price,
    seatLabels: seatLabels?.join(', ') || undefined,
    expiresAt,
  });
