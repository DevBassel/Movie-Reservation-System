import type { CreateOrderPayload, Order, OrderDetails } from '@/types/order';

import { apiClient } from './client';

export const ordersApi = {
  create: async (payload: CreateOrderPayload): Promise<Order> => {
    const { data } = await apiClient.post<Order>('/order', payload);
    return data;
  },
  getById: async (id: number, signal?: AbortSignal): Promise<OrderDetails> => {
    const { data } = await apiClient.get<OrderDetails>(`/order/${id}`, { signal });
    return data;
  },
};
