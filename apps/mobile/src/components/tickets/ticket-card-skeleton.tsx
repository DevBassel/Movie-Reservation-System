import { View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function TicketCardSkeleton() {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <View className="flex-row">
        <Skeleton className="h-36 w-24 rounded-none" />

        <View className="flex-1 gap-2 p-4">
          <View className="flex-row items-center justify-between gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-3.5 w-16" />
          </View>
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="mt-auto h-3.5 w-2/3" />
        </View>
      </View>
    </Card>
  );
}
