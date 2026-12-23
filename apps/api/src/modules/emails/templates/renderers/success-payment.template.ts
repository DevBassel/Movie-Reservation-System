import { renderEmailTemplate } from './email-renderer';

export const SucccessPaymentTemp = (
  orderId: string | number,
  movieId: string | number,
  seats: number,
  seatLabels: string[] = [],
) =>
  renderEmailTemplate('success-payment', {
    title: 'Payment successful',
    preheader: 'Payment confirmed. Your reservation is ready.',
    accent: '#10b981',
    orderId,
    movieId,
    seats,
    seatLabels: seatLabels?.join(', ') || undefined,
  });
