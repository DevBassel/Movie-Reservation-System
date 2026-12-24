import type { CreateOrderPayload, Order, OrderDetails, PaginatedOrders } from '@/types/order';

import { apiClient } from './client';

export type OrdersQuery = {
  page?: number;
  limit?: number;
};

export const ordersApi = {
  list: async (params: OrdersQuery = {}, signal?: AbortSignal): Promise<PaginatedOrders> => {
    const { data } = await apiClient.get<PaginatedOrders>('/order', { params, signal });
    return data;
  },
  create: async (payload: CreateOrderPayload): Promise<Order> => {
    const { data } = await apiClient.post<Order>('/order', payload);
    return data;
  },
  getById: async (id: number, signal?: AbortSignal): Promise<OrderDetails> => {
    const { data } = await apiClient.get<OrderDetails>(`/order/${id}`, { signal });
    return data;
  },
};
