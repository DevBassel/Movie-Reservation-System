import { Film } from 'lucide-react-native';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/icon';

type TicketPosterProps = {
  lowUri?: string | null;
  highUri?: string | null;
};

const styles = StyleSheet.create({
  poster: {
    width: '100%',
    height: '100%',
  },
});

export function TicketPoster({ lowUri, highUri }: TicketPosterProps) {
  const [loadedUri, setLoadedUri] = useState<string | null>(null);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const hasPoster = Boolean(highUri || lowUri);
  const placeholderUri = lowUri && lowUri !== highUri ? lowUri : null;
  const showHigh = Boolean(highUri) && failedUri !== highUri;
  const isHighLoaded = loadedUri === highUri;

  return (
    <View className="bg-muted w-24 overflow-hidden">
      {!hasPoster ? (
        <View className="flex-1 items-center justify-center">
          <Icon as={Film} className="text-muted-foreground size-8" />
        </View>
      ) : (
        <>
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
          {!highUri && lowUri ? (
            <Image
              source={{ uri: lowUri }}
              style={[StyleSheet.absoluteFill, styles.poster]}
              resizeMode="cover"
            />
          ) : null}
        </>
      )}
    </View>
  );
}
