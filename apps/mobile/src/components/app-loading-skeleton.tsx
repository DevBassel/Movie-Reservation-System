import { View } from 'react-native';

import { MovieCardSkeleton } from '@/components/home/movie-card-skeleton';
import { Skeleton } from '@/components/ui/skeleton';

const SKELETON_CARDS = [0, 1, 2];

export function AppLoadingSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading" className="bg-background flex-1 px-4 pt-16">
      <View className="w-full max-w-[720px] gap-4 self-center">
        <Skeleton className="h-11 w-full rounded-lg" />

        <View className="gap-1.5">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-4 w-full" />
        </View>

        <Skeleton className="h-4 w-20" />

        <View className="gap-4">
          {SKELETON_CARDS.map((item) => (
            <MovieCardSkeleton key={item} />
          ))}
        </View>
      </View>
    </View>
  );
}
