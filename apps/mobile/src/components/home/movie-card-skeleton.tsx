import { View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function MovieCardSkeleton() {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <View className="flex-row">
        <Skeleton className="h-44 w-28 rounded-none" />

        <View className="flex-1 gap-2 p-4">
          <View className="flex-row items-center gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-14 rounded-full" />
          </View>

          <Skeleton className="h-5 w-4/5" />
          <View className="gap-1.5">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-2/3" />
          </View>

          <View className="mt-auto flex-row items-center gap-2">
            <Skeleton className="size-4 rounded-full" />
            <Skeleton className="h-3.5 flex-1" />
          </View>
        </View>
      </View>
    </Card>
  );
}
