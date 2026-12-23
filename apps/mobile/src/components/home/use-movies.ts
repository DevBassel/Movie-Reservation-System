import { useEffect, useState } from 'react';

import { moviesApi, toApiError, type MoviesQuery } from '@/api';
import type { Movie } from '@/types/movie';

export type ShowtimeFilter = 'all' | 'today' | 'tomorrow' | 'week';

export type MovieFilters = {
  category: string | null;
  showtime: ShowtimeFilter;
};

export const DEFAULT_MOVIE_FILTERS: MovieFilters = {
  category: null,
  showtime: 'all',
};

type MoviesResultState = {
  key: string;
  movies: Movie[];
  page: number;
  pages: number;
  total: number;
  error: string | null;
};

const PAGE_LIMIT = 20;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function getDateRange(showtime: ShowtimeFilter): Pick<MoviesQuery, 'showTime' | 'betweenTime'> {
  if (showtime === 'all') return {};

  const now = new Date();

  if (showtime === 'today') {
    return {
      betweenTime: startOfDay(now).toISOString(),
      showTime: endOfDay(now).toISOString(),
    };
  }

  if (showtime === 'tomorrow') {
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    return {
      betweenTime: startOfDay(tomorrow).toISOString(),
      showTime: endOfDay(tomorrow).toISOString(),
    };
  }

  const weekEnd = new Date(now);
  weekEnd.setDate(now.getDate() + 6);
  return {
    betweenTime: startOfDay(now).toISOString(),
    showTime: endOfDay(weekEnd).toISOString(),
  };
}

function buildMoviesQuery(search: string, filters: MovieFilters, page: number): MoviesQuery {
  const trimmedSearch = search.trim();
  return {
    page,
    limit: PAGE_LIMIT,
    ...(trimmedSearch ? { name: trimmedSearch } : {}),
    ...(filters.category ? { category: filters.category } : {}),
    ...getDateRange(filters.showtime),
  };
}

function buildRequestKey(search: string, filters: MovieFilters, reloadToken: number): string {
  return [search, filters.category ?? '', filters.showtime, reloadToken].join('|');
}

function mergeCategoryNames(previous: string[], movies: Movie[]): string[] {
  const names = movies
    .map((movie) => movie.category?.name)
    .filter((name): name is string => Boolean(name));
  const merged = Array.from(new Set([...previous, ...names])).sort((a, b) => a.localeCompare(b));
  return merged.length === previous.length ? previous : merged;
}

export function useMovies(search: string, filters: MovieFilters) {
  const [result, setResult] = useState<MoviesResultState | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const requestKey = buildRequestKey(search, filters, reloadToken);
  const currentResult = result?.key === requestKey ? result : null;
  const isLoading = currentResult === null;
  const movies = currentResult?.movies ?? [];
  const page = currentResult?.page ?? 1;
  const pages = currentResult?.pages ?? 1;
  const total = currentResult?.total ?? 0;
  const error = currentResult?.error ?? null;

  useEffect(() => {
    const controller = new AbortController();
    const key = buildRequestKey(search, filters, reloadToken);

    moviesApi
      .list(buildMoviesQuery(search, filters, 1), controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setResult({
          key,
          movies: response.data,
          page: response.page,
          pages: response.pages,
          total: response.total,
          error: null,
        });
        setCategories((previous) => mergeCategoryNames(previous, response.data));
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          key,
          movies: [],
          page: 1,
          pages: 1,
          total: 0,
          error: toApiError(requestError).message,
        });
      });

    return () => controller.abort();
  }, [search, filters, reloadToken]);

  const loadMore = async () => {
    if (isLoading || isLoadingMore || isRefreshing || page >= pages) return;

    const activeKey = requestKey;
    const nextPage = page + 1;
    setIsLoadingMore(true);

    try {
      const response = await moviesApi.list(buildMoviesQuery(search, filters, nextPage));
      setResult((previous) => {
        if (!previous || previous.key !== activeKey) return previous;
        return {
          ...previous,
          movies: [...previous.movies, ...response.data],
          page: response.page,
          pages: response.pages,
          total: response.total,
          error: null,
        };
      });
      setCategories((previous) => mergeCategoryNames(previous, response.data));
    } catch (requestError) {
      const message = toApiError(requestError).message;
      setResult((previous) =>
        previous && previous.key === activeKey ? { ...previous, error: message } : previous,
      );
    } finally {
      setIsLoadingMore(false);
    }
  };

  const refresh = async () => {
    if (isLoading || isLoadingMore || isRefreshing) return;

    const activeKey = requestKey;
    setIsRefreshing(true);

    try {
      const response = await moviesApi.list(buildMoviesQuery(search, filters, 1));
      setResult((previous) => {
        if (!previous || previous.key !== activeKey) return previous;
        return {
          ...previous,
          movies: response.data,
          page: response.page,
          pages: response.pages,
          total: response.total,
          error: null,
        };
      });
      setCategories((previous) => mergeCategoryNames(previous, response.data));
    } catch (requestError) {
      const message = toApiError(requestError).message;
      setResult((previous) =>
        previous && previous.key === activeKey ? { ...previous, error: message } : previous,
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const retry = () => setReloadToken((value) => value + 1);

  return {
    movies,
    categories,
    page,
    pages,
    total,
    isLoading,
    isLoadingMore,
    isRefreshing,
    error,
    retry,
    refresh,
    loadMore,
  };
}
