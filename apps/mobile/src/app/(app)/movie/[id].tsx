import { useLocalSearchParams, useRouter } from 'expo-router';

import { MovieDetailScreen } from '@/components/movies/movie-detail-screen';

export default function MovieDetailRoute() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const rawId = Array.isArray(id) ? id[0] : id;
  const movieId = rawId && /^\d+$/.test(rawId) ? Number(rawId) : null;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  };

  return <MovieDetailScreen movieId={movieId} onBack={handleBack} />;
}
