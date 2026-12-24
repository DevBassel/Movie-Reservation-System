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

export type OrderMovie = {
  id: number;
  title: string;
  slug: string;
  discription: string;
  showtime: string;
  seats: number;
  reservs: number;
  price: number;
};

export type OrderDetails = Order & {
  movie?: OrderMovie | null;
  reservatId?: number | null;
  paymentId?: string | null;
  updatedAt?: string;
};

export type CreateOrderPayload = {
  movieId: number;
  seatLabels: string[];
};
