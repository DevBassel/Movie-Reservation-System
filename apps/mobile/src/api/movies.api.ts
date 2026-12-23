import type { PaginatedMovies } from '@/types/movie';

import { apiClient } from './client';

export type MoviesQuery = {
  page?: number;
  limit?: number;
  category?: string;
  name?: string;
  showTime?: string;
  betweenTime?: string;
};

export const moviesApi = {
  list: async (params: MoviesQuery = {}, signal?: AbortSignal): Promise<PaginatedMovies> => {
    const { data } = await apiClient.get<PaginatedMovies>('/movies', { params, signal });
    return data;
  },
};
