import { CalendarClock, Ticket } from 'lucide-react-native';
import { View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatDate, formatShowtime } from '@/lib/format';
import type { Reservat } from '@/types/reservat';

import { TicketPoster } from './ticket-poster';

export function ReservationCard({ reservation }: { reservation: Reservat }) {
  const movie = reservation.movie;
  const poster = movie?.poster;
  const seatLabels = reservation.seatLabels ?? [];

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <View className="flex-row">
        <TicketPoster
          key={poster?.url ?? poster?.lowUrl ?? movie?.id ?? reservation.id}
          lowUri={poster?.lowUrl}
          highUri={poster?.url}
        />

        <View className="flex-1 gap-2 p-4">
          <View className="flex-row items-center justify-between gap-2">
            <Badge variant="outline" className="border-success/40 bg-success/10">
              <Text className="text-success text-xs font-medium">Confirmed</Text>
            </Badge>
            <Text variant="small" className="text-muted-foreground">
              {formatDate(reservation.createdAt)}
            </Text>
          </View>

          <Text variant="h4" numberOfLines={2}>
            {movie?.title ?? 'Movie tickets'}
          </Text>

          {movie?.showtime ? (
            <View className="flex-row items-center gap-2">
              <Icon as={CalendarClock} className="text-muted-foreground size-4" />
              <Text variant="small" className="text-muted-foreground flex-1" numberOfLines={1}>
                {formatShowtime(movie.showtime)}
              </Text>
            </View>
          ) : null}

          <View className="mt-auto flex-row items-center gap-2">
            <Icon as={Ticket} className="text-muted-foreground size-4" />
            <Text variant="small" className="flex-1" numberOfLines={2}>
              {reservation.seats} {reservation.seats === 1 ? 'seat' : 'seats'}
              {seatLabels.length > 0 ? ` · ${seatLabels.join(', ')}` : ''}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
}
