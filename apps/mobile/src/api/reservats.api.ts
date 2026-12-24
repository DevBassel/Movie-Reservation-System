import type { PaginatedReservats } from '@/types/reservat';

import { apiClient } from './client';

export type ReservatsQuery = {
  page?: number;
  limit?: number;
};

export const reservatsApi = {
  list: async (params: ReservatsQuery = {}, signal?: AbortSignal): Promise<PaginatedReservats> => {
    const { data } = await apiClient.get<PaginatedReservats>('/reservat', { params, signal });
    return data;
  },
};
