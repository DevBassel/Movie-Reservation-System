import {
  ArrowLeft,
  Armchair,
  CalendarClock,
  CircleDollarSign,
  LayoutGrid,
  Ticket,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { formatShowtime } from '@/lib/format';
import { buildMovieSeats } from '@/lib/seat-layout';

import { MovieScreenMonitor } from './movie-screen-monitor';
import { MovieSeatsGrid } from './movie-seats-grid';
import { useMovie } from './use-movie';
import { useMovieSeats } from './use-movie-seats';

type MovieDetailScreenProps = {
  movieId: number | null;
  onBack: () => void;
};

type DetailRowProps = {
  icon: LucideIcon;
  label: string;
  value: string;
};

function DetailRow({ icon, label, value }: DetailRowProps) {
  return (
    <View className="flex-row items-center gap-3">
      <View className="bg-secondary size-10 items-center justify-center rounded-full">
        <Icon as={icon} className="text-primary size-5" />
      </View>
      <View className="flex-1">
        <Text variant="small" className="text-muted-foreground">
          {label}
        </Text>
        <Text className="font-medium">{value}</Text>
      </View>
    </View>
  );
}

function DetailLoading() {
  return (
    <View className="gap-6">
      <View className="flex-row items-center gap-3">
        <Skeleton className="size-10 rounded-full" />
        <Skeleton className="h-5 w-32" />
      </View>
      <Skeleton className="aspect-video w-full rounded-2xl" />
      <View className="gap-2">
        <Skeleton className="h-7 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </View>
      <View className="gap-4 rounded-xl border p-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </View>
    </View>
  );
}

export function MovieDetailScreen({ movieId, onBack }: MovieDetailScreenProps) {
  const { movie, error, isLoading, retry } = useMovie(movieId);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const {
    seatMap,
    error: seatsError,
    isLoading: isSeatsLoading,
    isRefreshing: isSeatsRefreshing,
    retry: retrySeats,
    refresh: refreshSeats,
  } = useMovieSeats(movie?.id ?? null);

  const backgroundUri = movie?.poster?.url ?? movie?.poster?.lowUrl ?? null;

  const handleRefreshSeats = async () => {
    const refreshedSeatMap = await refreshSeats();
    if (!refreshedSeatMap) return;

    const availableLabels = new Set(
      buildMovieSeats(refreshedSeatMap)
        .filter((seat) => seat.status === 'available')
        .map((seat) => seat.label),
    );

    setSelectedSeats((current) => {
      const next = current.filter((label) => availableLabels.has(label));
      return next.length === current.length ? current : next;
    });
  };

  return (
    <Screen
      contentContainerClassName="gap-6 pt-4 pb-16"
      refreshing={isSeatsRefreshing}
      onRefresh={movie ? () => void handleRefreshSeats() : undefined}
      background={
        backgroundUri ? (
          <>
            <Image
              source={{ uri: backgroundUri }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
              blurRadius={4}
            />
            <View className="bg-background/80 absolute inset-0" />
          </>
        ) : null
      }>
      <View className="flex-row items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onPress={onBack}
          accessibilityLabel="Go back"
          className="rounded-full">
          <Icon as={ArrowLeft} className="text-foreground" />
        </Button>
        <Text variant="large" className="flex-1" numberOfLines={1}>
          {movie?.title ?? 'Movie details'}
        </Text>
      </View>

      {movieId === null ? (
        <Card className="gap-4 py-6">
          <CardHeader className="gap-2">
            <CardTitle>Movie not found</CardTitle>
            <CardDescription>This movie link is invalid.</CardDescription>
          </CardHeader>
          <View className="px-6">
            <Button variant="outline" onPress={onBack}>
              <Text>Go back</Text>
            </Button>
          </View>
        </Card>
      ) : isLoading ? (
        <DetailLoading />
      ) : error || !movie ? (
        <Card className="gap-4 py-6">
          <CardHeader className="gap-2">
            <CardTitle>Could not load movie</CardTitle>
            <CardDescription>{error ?? 'Movie not found'}</CardDescription>
          </CardHeader>
          <View className="flex-row gap-3 px-6">
            <Button variant="outline" className="flex-1" onPress={onBack}>
              <Text>Go back</Text>
            </Button>
            <Button className="flex-1" onPress={retry}>
              <Text>Try again</Text>
            </Button>
          </View>
        </Card>
      ) : (
        <>
          <View className="gap-5">
            <DetailRow
              icon={CalendarClock}
              label="Showtime"
              value={formatShowtime(movie.showtime)}
            />
            <MovieScreenMonitor key={movie.poster?.url ?? movie.poster?.lowUrl} movie={movie} />
            <MovieSeatsGrid
              movieId={movie.id}
              movieTitle={movie.title}
              price={movie.price}
              seatMap={seatMap}
              error={seatsError}
              isLoading={isSeatsLoading}
              onRetry={retrySeats}
              onRefresh={() => void handleRefreshSeats()}
              selectedSeats={selectedSeats}
              onSelectedSeatsChange={setSelectedSeats}
            />
          </View>
        </>
      )}
    </Screen>
  );
}
