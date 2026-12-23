import { useEffect, useState } from 'react';

import { moviesApi, toApiError } from '@/api';
import type { Movie } from '@/types/movie';

type MovieResultState = {
  id: number;
  movie: Movie | null;
  error: string | null;
};

export function useMovie(movieId: number | null) {
  const [result, setResult] = useState<MovieResultState | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const currentResult = movieId !== null && result?.id === movieId ? result : null;
  const isLoading = movieId !== null && currentResult === null;
  const movie = currentResult?.movie ?? null;
  const error = currentResult?.error ?? null;

  useEffect(() => {
    if (movieId === null) return;

    const controller = new AbortController();

    moviesApi
      .getById(movieId, controller.signal)
      .then((movieResponse) => {
        if (controller.signal.aborted) return;
        setResult({ id: movieId, movie: movieResponse, error: null });
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          id: movieId,
          movie: null,
          error: toApiError(requestError).message,
        });
      });

    return () => controller.abort();
  }, [movieId, reloadToken]);

  const retry = () => setReloadToken((value) => value + 1);

  return { movie, error, isLoading, retry };
}
