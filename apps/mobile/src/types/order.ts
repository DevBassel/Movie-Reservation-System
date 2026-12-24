export type OrderStatus = 'pending' | 'failed' | 'canceled' | 'successed';

export type Order = {
  id: number;
  movieId: number;
  seats: number;
  seatLabels: string[];
  total: number;
  status: OrderStatus;
  expiresAt: string | null;
  createdAt: string;
};

export type CreateOrderPayload = {
  movieId: number;
  seatLabels: string[];
};
