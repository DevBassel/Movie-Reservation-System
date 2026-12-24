import type { CreateOrderPayload, Order } from '@/types/order';

import { apiClient } from './client';

export const ordersApi = {
  create: async (payload: CreateOrderPayload): Promise<Order> => {
    const { data } = await apiClient.post<Order>('/order', payload);
    return data;
  },
};
