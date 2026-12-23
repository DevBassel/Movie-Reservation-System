import {
  ArrowLeft,
  Armchair,
  CalendarClock,
  CircleDollarSign,
  Film,
  LayoutGrid,
  Ticket,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { formatShowtime } from '@/lib/format';
import type { Movie } from '@/types/movie';

import { useMovie } from './use-movie';

type MovieDetailScreenProps = {
  movieId: number | null;
  onBack: () => void;
};

function MoviePoster({ movie }: { movie: Movie }) {
  const poster = movie.poster;
  const [loadedUri, setLoadedUri] = useState<string | null>(null);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const placeholderUri = poster?.lowUrl && poster.lowUrl !== poster.url ? poster.lowUrl : null;
  const showHigh = Boolean(poster?.url) && failedUri !== poster?.url;
  const isHighLoaded = loadedUri === poster?.url;

  if (!poster?.url && !poster?.lowUrl) {
    return (
      <View className="bg-muted border-border h-80 w-56 items-center justify-center self-center overflow-hidden rounded-2xl border">
        <Icon as={Film} className="text-muted-foreground size-12" />
      </View>
    );
  }

  return (
    <View className="bg-muted border-border h-80 w-56 self-center overflow-hidden rounded-2xl border shadow-lg shadow-black/20">
      {placeholderUri ? (
        <Image
          source={{ uri: placeholderUri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          blurRadius={10}
        />
      ) : null}
      {showHigh && poster.url ? (
        <Image
          source={{ uri: poster.url }}
          style={[StyleSheet.absoluteFill, { opacity: isHighLoaded ? 1 : 0 }]}
          resizeMode="cover"
          onLoad={() => setLoadedUri(poster.url)}
          onError={() => setFailedUri(poster.url)}
        />
      ) : poster.lowUrl && !poster.url ? (
        <Image source={{ uri: poster.lowUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : null}
    </View>
  );
}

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
      <Skeleton className="h-80 w-56 self-center rounded-2xl" />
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

  const backgroundUri = movie?.poster?.url ?? movie?.poster?.lowUrl ?? null;

  return (
    <Screen
      contentContainerClassName="gap-6 pt-4 pb-16"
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
        <Text variant="large">Movie details</Text>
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
          <MoviePoster key={movie.poster?.url ?? movie.poster?.lowUrl} movie={movie} />

          <View className="gap-3">
            <View className="flex-row flex-wrap items-center gap-2">
              {movie.category?.name ? (
                <Badge variant="secondary">
                  <Text>{movie.category.name}</Text>
                </Badge>
              ) : null}
              <Badge variant="outline">
                <Text>${Number(movie.price).toFixed(2)}</Text>
              </Badge>
            </View>

            <Text variant="h3" className="text-left">
              {movie.title}
            </Text>
            <Text className="leading-6">{movie.discription}</Text>
          </View>

          <Card className="gap-4 py-5">
            <View className="gap-4 px-5">
              <DetailRow
                icon={CalendarClock}
                label="Showtime"
                value={formatShowtime(movie.showtime)}
              />
              <DetailRow
                icon={Armchair}
                label="Available seats"
                value={`${Math.max(movie.seats - movie.reservs, 0)} of ${movie.seats}`}
              />
              <DetailRow
                icon={LayoutGrid}
                label="Seating layout"
                value={`${movie.rows} rows x ${movie.seatsPerRow} seats per row`}
              />
              <DetailRow
                icon={CircleDollarSign}
                label="Ticket price"
                value={`$${Number(movie.price).toFixed(2)}`}
              />
              <DetailRow icon={Ticket} label="Reserved seats" value={`${movie.reservs}`} />
              <DetailRow icon={Users} label="Total capacity" value={`${movie.seats} seats`} />
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}
