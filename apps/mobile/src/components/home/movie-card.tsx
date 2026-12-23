import { CalendarClock, Film } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatShowtime } from '@/lib/format';
import type { Movie } from '@/types/movie';

type ProgressivePosterProps = {
  lowUri?: string | null;
  highUri?: string | null;
};

function ProgressivePoster({ lowUri, highUri }: ProgressivePosterProps) {
  const [loadedUri, setLoadedUri] = useState<string | null>(null);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const placeholderUri = lowUri && lowUri !== highUri ? lowUri : null;
  const showHigh = Boolean(highUri) && failedUri !== highUri;
  const isHighLoaded = loadedUri === highUri;

  return (
    <View className="bg-muted w-28 overflow-hidden">
      {placeholderUri ? (
        <Image
          source={{ uri: placeholderUri }}
          style={[StyleSheet.absoluteFill, styles.poster]}
          resizeMode="cover"
          blurRadius={10}
        />
      ) : null}
      {showHigh && highUri ? (
        <Image
          source={{ uri: highUri }}
          style={[StyleSheet.absoluteFill, styles.poster, { opacity: isHighLoaded ? 1 : 0 }]}
          resizeMode="cover"
          onLoad={() => setLoadedUri(highUri)}
          onError={() => setFailedUri(highUri)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  poster: {
    width: '100%',
    height: '100%',
  },
});

type MovieCardProps = {
  movie: Movie;
  onPress?: () => void;
};

export function MovieCard({ movie, onPress }: MovieCardProps) {
  const poster = movie.poster;
  const hasPoster = Boolean(poster?.url || poster?.lowUrl);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`View ${movie.title}`}
      className="active:opacity-90">
      <Card className="gap-0 overflow-hidden py-0">
        <View className="flex-row">
          {hasPoster ? (
            <ProgressivePoster
              key={poster?.url ?? poster?.lowUrl}
              lowUri={poster?.lowUrl}
              highUri={poster?.url}
            />
          ) : (
            <View className="bg-muted h-44 w-28 items-center justify-center">
              <Icon as={Film} className="text-muted-foreground size-8" />
            </View>
          )}

          <View className="flex-1 gap-2 p-4">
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

            <Text variant="h4" numberOfLines={2}>
              {movie.title}
            </Text>
            <Text variant="muted" numberOfLines={3}>
              {movie.discription}
            </Text>

            <View className="mt-auto flex-row items-center gap-2">
              <Icon as={CalendarClock} className="text-muted-foreground size-4" />
              <Text variant="small" className="text-muted-foreground flex-1" numberOfLines={1}>
                {formatShowtime(movie.showtime)}
              </Text>
            </View>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
