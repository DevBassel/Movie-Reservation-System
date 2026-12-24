import { useCallback, useEffect, useRef, useState } from 'react';

import { moviesApi, toApiError } from '@/api';
import type { MovieSeatMap } from '@/types/movie';

type SeatMapResultState = {
  id: number;
  seatMap: MovieSeatMap | null;
  error: string | null;
};

type RefreshState = {
  movieId: number;
  controller: AbortController;
};

export function useMovieSeats(movieId: number | null) {
  const [result, setResult] = useState<SeatMapResultState | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [refreshState, setRefreshState] = useState<RefreshState | null>(null);
  const reloadControllerRef = useRef<AbortController | null>(null);
  const refreshControllerRef = useRef<AbortController | null>(null);

  const currentResult = movieId !== null && result?.id === movieId ? result : null;
  const isLoading = movieId !== null && currentResult === null;
  const seatMap = currentResult?.seatMap ?? null;
  const error = currentResult?.error ?? null;
  const isRefreshing =
    movieId !== null &&
    refreshState?.movieId === movieId &&
    !refreshState.controller.signal.aborted;

  useEffect(() => {
    if (movieId === null) return;

    const controller = new AbortController();
    reloadControllerRef.current = controller;

    moviesApi
      .getSeats(movieId, controller.signal)
      .then((seatMapResponse) => {
        if (controller.signal.aborted) return;
        setResult({ id: movieId, seatMap: seatMapResponse, error: null });
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          id: movieId,
          seatMap: null,
          error: toApiError(requestError).message,
        });
      });

    return () => {
      controller.abort();
      if (reloadControllerRef.current === controller) {
        reloadControllerRef.current = null;
      }
    };
  }, [movieId, reloadToken]);

  useEffect(() => {
    return () => {
      refreshControllerRef.current?.abort();
      refreshControllerRef.current = null;
    };
  }, [movieId]);

  const refresh = useCallback(async (): Promise<MovieSeatMap | null> => {
    if (movieId === null || isLoading || isRefreshing) return null;

    reloadControllerRef.current?.abort();
    refreshControllerRef.current?.abort();

    const controller = new AbortController();
    refreshControllerRef.current = controller;
    setRefreshState({ movieId, controller });
    setResult((previous) =>
      previous && previous.id === movieId && previous.error
        ? { ...previous, error: null }
        : previous,
    );

    try {
      const seatMapResponse = await moviesApi.getSeats(movieId, controller.signal);
      if (controller.signal.aborted) return null;
      setResult({ id: movieId, seatMap: seatMapResponse, error: null });
      return seatMapResponse;
    } catch (requestError: unknown) {
      if (controller.signal.aborted) return null;
      const message = toApiError(requestError).message;
      setResult((previous) => {
        if (!previous || previous.id !== movieId) return previous;
        return { ...previous, error: message };
      });
      return null;
    } finally {
      if (refreshControllerRef.current === controller) {
        refreshControllerRef.current = null;
      }
      setRefreshState((current) => (current?.controller === controller ? null : current));
    }
  }, [isLoading, isRefreshing, movieId]);

  const retry = () => setReloadToken((value) => value + 1);

  return { seatMap, error, isLoading, isRefreshing, retry, refresh };
}
