import { Reservat } from 'src/modules/reservat/entities/reservat.entity';
import { renderEmailTemplate } from './email-renderer';

export const NotifyReservatTemp = (reservat: Reservat) => {
  const movieTitle = reservat.movie?.title ?? 'Your movie';

  return renderEmailTemplate('notify-reservat', {
    title: 'Your movie showtime is coming up',
    preheader: `${movieTitle} starts soon. Check your seats and showtime.`,
    accent: '#f59e0b',
    userName: reservat.user?.name ?? 'guest',
    movieTitle,
    posterUrl: reservat.movie?.poster?.url,
    showtime: reservat.movie?.showtime,
    seats: reservat.seats,
    seatLabels: reservat.seatLabels?.join(', ') || undefined,
    reservationId: reservat.id,
  });
};
