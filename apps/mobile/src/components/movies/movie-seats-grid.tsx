import { RefreshCw } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { buildMovieSeats } from '@/lib/seat-layout';
import { cn } from '@/lib/utils';
import type { MovieSeat, MovieSeatStatus } from '@/types/movie';

import { useMovieSeats } from './use-movie-seats';

const SEAT_STATUS_CLASSNAME: Record<MovieSeatStatus, string> = {
  available: 'border-border bg-muted',
  pending: 'border-warning bg-warning',
  reserved: 'border-primary bg-primary',
};

const SEAT_STATUS_TEXT_CLASSNAME: Record<MovieSeatStatus, string> = {
  available: 'text-muted-foreground',
  pending: 'text-white dark:text-background',
  reserved: 'text-primary-foreground',
};

const LEGEND: { status: MovieSeatStatus; label: string }[] = [
  { status: 'available', label: 'Available' },
  { status: 'pending', label: 'Pending' },
  { status: 'reserved', label: 'Reserved' },
];

const SKELETON_ROWS = [0, 1, 2, 3];
const SKELETON_SEATS = [0, 1, 2];

function Seat({ seat }: { seat: MovieSeat }) {
  return (
    <View
      accessible
      accessibilityLabel={`Seat ${seat.label}, ${seat.status}`}
      className={cn(
        'h-8 w-8 items-center justify-center rounded-md border',
        SEAT_STATUS_CLASSNAME[seat.status],
      )}>
      <Text className={cn('text-xs font-semibold', SEAT_STATUS_TEXT_CLASSNAME[seat.status])}>
        {seat.label}
      </Text>
    </View>
  );
}

function groupSeatsByRow(seats: MovieSeat[]) {
  const rows = new Map<string, MovieSeat[]>();

  for (const seat of seats) {
    const rowSeats = rows.get(seat.row);
    if (rowSeats) {
      rowSeats.push(seat);
    } else {
      rows.set(seat.row, [seat]);
    }
  }

  return Array.from(rows.entries()).map(([row, rowSeats]) => ({
    row,
    seats: [...rowSeats].sort((a, b) => a.column - b.column),
  }));
}

function SeatsLoading() {
  return (
    <View className="w-full items-center gap-2" accessible accessibilityLabel="Loading seats">
      {SKELETON_ROWS.map((row) => (
        <View key={row} className="flex-row items-center gap-1.5">
          <Skeleton className="h-3 w-4" />
          <View className="flex-row gap-1.5">
            {SKELETON_SEATS.map((seat) => (
              <Skeleton key={seat} className="size-8 rounded-md" />
            ))}
          </View>
          <View className="w-8" />
          <View className="flex-row gap-1.5">
            {SKELETON_SEATS.map((seat) => (
              <Skeleton key={seat} className="size-8 rounded-md" />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

export function MovieSeatsGrid({ movieId }: { movieId: number }) {
  const { seatMap, isLoading, error, retry } = useMovieSeats(movieId);
  const seats = seatMap ? buildMovieSeats(seatMap) : [];
  const rows = groupSeatsByRow(seats);
  const totalSeats = seats.length;
  const reservedSeats = seatMap?.reservedSeats.length ?? 0;

  return (
    <View className="w-full items-center gap-4">
      {isLoading ? (
        <SeatsLoading />
      ) : error || !seatMap ? (
        <View className="items-center gap-2 py-2">
          <Text variant="muted" className="text-center">
            {error ?? 'Could not load seats'}
          </Text>
          <Button variant="outline" size="sm" onPress={retry}>
            <Icon as={RefreshCw} className="size-3.5" />
            <Text>Try again</Text>
          </Button>
        </View>
      ) : (
        <>
          <View className="flex-row items-center gap-2">
            <View className="bg-primary size-2 rounded-full" />
            <Text variant="small" className="text-muted-foreground">
              Reserved {reservedSeats} of {totalSeats}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="w-full"
            contentContainerClassName="min-w-full flex-grow items-center justify-center">
            <View className="items-center gap-2 self-center">
              {rows.map(({ row, seats }) => {
                const splitIndex = Math.ceil(seats.length / 2);
                const leftSeats = seats.slice(0, splitIndex);
                const rightSeats = seats.slice(splitIndex);
                const hasAisle = leftSeats.length > 0 && rightSeats.length > 0;

                return (
                  <View key={row} className="flex-row items-center gap-1.5">
                    <Text variant="small" className="text-muted-foreground w-4 text-center">
                      {row}
                    </Text>
                    <View className="flex-row gap-1.5">
                      {leftSeats.map((seat) => (
                        <Seat key={seat.label} seat={seat} />
                      ))}
                    </View>
                    {hasAisle ? <View className="w-8" /> : null}
                    {rightSeats.length > 0 ? (
                      <View className="flex-row gap-1.5">
                        {rightSeats.map((seat) => (
                          <Seat key={seat.label} seat={seat} />
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <View className="flex-row flex-wrap items-center justify-center gap-4">
            {LEGEND.map(({ status, label }) => (
              <View key={status} className="flex-row items-center gap-1.5">
                <View className={cn('size-3 rounded-sm border', SEAT_STATUS_CLASSNAME[status])} />
                <Text variant="small" className="text-muted-foreground">
                  {label}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}
