import { useEffect, useState } from 'react';

import { toApiError } from '@/api';
import type { Paginated } from '@/types/pagination';

export type PaginatedQuery = {
  page: number;
  limit: number;
};

export type FetchPaginatedPage<T> = (
  params: PaginatedQuery,
  signal?: AbortSignal,
) => Promise<Paginated<T>>;

type ListState<T> = {
  reloadToken: number;
  items: T[];
  page: number;
  pages: number;
  total: number;
  error: string | null;
};

const DEFAULT_PAGE_LIMIT = 10;

export type PaginatedListResult<T> = {
  items: T[];
  page: number;
  pages: number;
  total: number;
  isLoading: boolean;
  isLoadingMore: boolean;
  isRefreshing: boolean;
  error: string | null;
  retry: () => void;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
};

export function usePaginatedList<T>(
  fetchPage: FetchPaginatedPage<T>,
  limit: number = DEFAULT_PAGE_LIMIT,
): PaginatedListResult<T> {
  const [state, setState] = useState<ListState<T> | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const current = state?.reloadToken === reloadToken ? state : null;
  const isLoading = current === null;
  const items = current?.items ?? [];
  const page = current?.page ?? 1;
  const pages = current?.pages ?? 1;
  const total = current?.total ?? 0;
  const error = current?.error ?? null;

  useEffect(() => {
    const controller = new AbortController();

    fetchPage({ page: 1, limit }, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setState({
          reloadToken,
          items: response.data,
          page: response.page,
          pages: response.pages,
          total: response.total,
          error: null,
        });
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          reloadToken,
          items: [],
          page: 1,
          pages: 1,
          total: 0,
          error: toApiError(requestError).message,
        });
      });

    return () => controller.abort();
  }, [fetchPage, limit, reloadToken]);

  const loadMore = async () => {
    if (isLoading || isLoadingMore || isRefreshing || page >= pages) return;

    const activeToken = reloadToken;
    const nextPage = page + 1;
    setIsLoadingMore(true);

    try {
      const response = await fetchPage({ page: nextPage, limit });
      setState((previous) => {
        if (!previous || previous.reloadToken !== activeToken) return previous;
        return {
          ...previous,
          items: [...previous.items, ...response.data],
          page: response.page,
          pages: response.pages,
          total: response.total,
          error: null,
        };
      });
    } catch (requestError) {
      const message = toApiError(requestError).message;
      setState((previous) =>
        previous && previous.reloadToken === activeToken
          ? { ...previous, error: message }
          : previous,
      );
    } finally {
      setIsLoadingMore(false);
    }
  };

  const refresh = async () => {
    if (isLoading || isLoadingMore || isRefreshing) return;

    const activeToken = reloadToken;
    setIsRefreshing(true);

    try {
      const response = await fetchPage({ page: 1, limit });
      setState((previous) => {
        if (!previous || previous.reloadToken !== activeToken) return previous;
        return {
          ...previous,
          items: response.data,
          page: response.page,
          pages: response.pages,
          total: response.total,
          error: null,
        };
      });
    } catch (requestError) {
      const message = toApiError(requestError).message;
      setState((previous) =>
        previous && previous.reloadToken === activeToken
          ? { ...previous, error: message }
          : previous,
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const retry = () => setReloadToken((value) => value + 1);

  return {
    items,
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
