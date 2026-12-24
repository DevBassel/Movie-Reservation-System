import { Film } from 'lucide-react-native';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import type { Movie } from '@/types/movie';

export function MovieScreenMonitor({ movie }: { movie: Movie }) {
  const poster = movie.poster;
  const [loadedUri, setLoadedUri] = useState<string | null>(null);
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const placeholderUri = poster?.lowUrl && poster.lowUrl !== poster.url ? poster.lowUrl : null;
  const showHigh = Boolean(poster?.url) && failedUri !== poster?.url;
  const isHighLoaded = loadedUri === poster?.url;
  const backdropUri = placeholderUri ?? poster?.url ?? poster?.lowUrl ?? null;
  const hasPoster = Boolean(poster?.url || poster?.lowUrl);

  return (
    <View className="items-center gap-3">
      <View className="border-primary/40 bg-card w-full overflow-hidden rounded-2xl border-2 p-1.5 shadow-lg shadow-black/25">
        <View className="bg-muted aspect-video w-full overflow-hidden rounded-xl">
          {hasPoster ? (
            <>
              {backdropUri ? (
                <Image
                  source={{ uri: backdropUri }}
                  style={StyleSheet.absoluteFill}
                  resizeMode="cover"
                  blurRadius={18}
                />
              ) : null}

              {showHigh && poster?.url ? (
                <Image
                  source={{ uri: poster.url }}
                  style={[StyleSheet.absoluteFill, { opacity: isHighLoaded ? 1 : 0 }]}
                  resizeMode="contain"
                  onLoad={() => setLoadedUri(poster.url)}
                  onError={() => setFailedUri(poster.url)}
                />
              ) : poster?.lowUrl ? (
                <Image
                  source={{ uri: poster.lowUrl }}
                  style={StyleSheet.absoluteFill}
                  resizeMode="contain"
                />
              ) : null}

              <View className="absolute inset-0 bg-black/15" />
            </>
          ) : (
            <View className="flex-1 items-center justify-center">
              <Icon as={Film} className="text-muted-foreground size-12" />
            </View>
          )}

          {movie.category?.name ? (
            <Badge variant="secondary" className="absolute top-3 left-3 z-10 bg-black/70">
              <Text className="text-white">{movie.category.name}</Text>
            </Badge>
          ) : null}

          <Badge variant="secondary" className="absolute top-3 right-3 z-10 bg-black/70">
            <Text className="text-white">${Number(movie.price).toFixed(2)}</Text>
          </Badge>
        </View>
      </View>

      <View className="w-full flex-row items-center gap-3">
        <View className="bg-border h-px flex-1" />
        <Text variant="small" className="text-muted-foreground tracking-[4px] uppercase">
          Screen
        </Text>
        <View className="bg-border h-px flex-1" />
      </View>
    </View>
  );
}
