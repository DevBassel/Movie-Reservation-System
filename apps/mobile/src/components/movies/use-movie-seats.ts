import { useEffect, useState } from 'react';

import { moviesApi, toApiError } from '@/api';
import type { MovieSeatMap } from '@/types/movie';

type SeatMapResultState = {
  id: number;
  seatMap: MovieSeatMap | null;
  error: string | null;
};

export function useMovieSeats(movieId: number | null) {
  const [result, setResult] = useState<SeatMapResultState | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const currentResult = movieId !== null && result?.id === movieId ? result : null;
  const isLoading = movieId !== null && currentResult === null;
  const seatMap = currentResult?.seatMap ?? null;
  const error = currentResult?.error ?? null;

  useEffect(() => {
    if (movieId === null) return;

    const controller = new AbortController();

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

    return () => controller.abort();
  }, [movieId, reloadToken]);

  const retry = () => setReloadToken((value) => value + 1);

  return { seatMap, error, isLoading, retry };
}
