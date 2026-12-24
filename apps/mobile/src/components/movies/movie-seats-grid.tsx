import { useRouter } from 'expo-router';
import { RefreshCw } from 'lucide-react-native';
import { useState, type Dispatch, type SetStateAction } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { ordersApi, toApiError } from '@/api';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/hooks/use-auth';
import { buildMovieSeats } from '@/lib/seat-layout';
import { cn } from '@/lib/utils';
import type { MovieSeat, MovieSeatMap, MovieSeatStatus } from '@/types/movie';

const MAX_SEATS = 5;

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

const SELECTED_SEAT_CLASSNAME = 'border-success bg-success/20';
const SELECTED_SEAT_TEXT_CLASSNAME = 'text-success';

const LEGEND: { status: MovieSeatStatus; label: string }[] = [
  { status: 'available', label: 'Available' },
  { status: 'pending', label: 'Pending' },
  { status: 'reserved', label: 'Reserved' },
];

const SKELETON_ROWS = [0, 1, 2, 3];
const SKELETON_SEATS = [0, 1, 2];

function Seat({
  seat,
  selected,
  onPress,
}: {
  seat: MovieSeat;
  selected: boolean;
  onPress: () => void;
}) {
  const isAvailable = seat.status === 'available';

  return (
    <Pressable
      accessible
      role="button"
      disabled={!isAvailable}
      accessibilityState={{ disabled: !isAvailable, selected }}
      accessibilityLabel={`Seat ${seat.label}, ${selected ? 'selected' : seat.status}`}
      onPress={onPress}
      className={cn(
        'h-8 w-8 items-center justify-center rounded-md border',
        selected ? SELECTED_SEAT_CLASSNAME : SEAT_STATUS_CLASSNAME[seat.status],
      )}>
      <Text
        className={cn(
          'text-xs font-semibold',
          selected ? SELECTED_SEAT_TEXT_CLASSNAME : SEAT_STATUS_TEXT_CLASSNAME[seat.status],
        )}>
        {seat.label}
      </Text>
    </Pressable>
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

export function MovieSeatsGrid({
  movieId,
  movieTitle,
  price,
  seatMap,
  error,
  isLoading,
  onRetry,
  onRefresh,
  selectedSeats,
  onSelectedSeatsChange,
}: {
  movieId: number;
  movieTitle: string;
  price: number;
  seatMap: MovieSeatMap | null;
  error: string | null;
  isLoading: boolean;
  onRetry: () => void;
  onRefresh: () => void;
  selectedSeats: string[];
  onSelectedSeatsChange: Dispatch<SetStateAction<string[]>>;
}) {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { isAuthenticated } = useAuth();

  const seats = seatMap ? buildMovieSeats(seatMap) : [];
  const rows = groupSeatsByRow(seats);
  const totalSeats = seats.length;
  const reservedSeats = seatMap?.reservedSeats.length ?? 0;
  const selectedSet = new Set(selectedSeats);
  const totalPrice = Number(price) * selectedSeats.length;

  const handleSeatPress = (seat: MovieSeat) => {
    if (seat.status !== 'available') return;

    setSubmitError(null);

    if (selectedSet.has(seat.label)) {
      onSelectedSeatsChange((current) => current.filter((label) => label !== seat.label));
      setNotice(null);
      return;
    }

    if (selectedSeats.length >= MAX_SEATS) {
      setNotice(`You can select up to ${MAX_SEATS} seats`);
      return;
    }

    onSelectedSeatsChange((current) => [...current, seat.label]);
    setNotice(null);
  };

  const handleCreateOrder = async () => {
    if (selectedSeats.length === 0 || isSubmitting) return;

    if (!isAuthenticated) {
      router.push({
        pathname: '/sign-in',
        params: { returnTo: `/movie/${movieId}` },
      });
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setNotice(null);

    try {
      const order = await ordersApi.create({
        movieId,
        seatLabels: selectedSeats,
      });
      onSelectedSeatsChange([]);
      onRetry();
      router.push({
        pathname: '/payment/[orderId]',
        params: {
          orderId: String(order.id),
          movieId: String(order.movieId),
          movieTitle,
          seats: String(order.seats),
          seatLabels: JSON.stringify(order.seatLabels),
          total: String(order.total),
          status: order.status,
          expiresAt: order.expiresAt ?? '',
          createdAt: order.createdAt ?? '',
        },
      });
    } catch (requestError: unknown) {
      setSubmitError(toApiError(requestError).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View className="w-full items-center gap-4">
      {isLoading ? (
        <SeatsLoading />
      ) : !seatMap ? (
        <View className="items-center gap-2 py-2">
          <Text variant="muted" className="text-center">
            {error ?? 'Could not load seats'}
          </Text>
          <Button variant="outline" size="sm" onPress={onRetry}>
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

          {error ? (
            <View className="items-center gap-2">
              <Text variant="small" className="text-destructive text-center">
                {error}
              </Text>
              <Button variant="outline" size="sm" onPress={onRefresh}>
                <Icon as={RefreshCw} className="size-3.5" />
                <Text>Try again</Text>
              </Button>
            </View>
          ) : null}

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
                        <Seat
                          key={seat.label}
                          seat={seat}
                          selected={selectedSet.has(seat.label)}
                          onPress={() => handleSeatPress(seat)}
                        />
                      ))}
                    </View>
                    {hasAisle ? <View className="w-8" /> : null}
                    {rightSeats.length > 0 ? (
                      <View className="flex-row gap-1.5">
                        {rightSeats.map((seat) => (
                          <Seat
                            key={seat.label}
                            seat={seat}
                            selected={selectedSet.has(seat.label)}
                            onPress={() => handleSeatPress(seat)}
                          />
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
            <View className="flex-row items-center gap-1.5">
              <View className={cn('size-3 rounded-sm border', SELECTED_SEAT_CLASSNAME)} />
              <Text variant="small" className="text-muted-foreground">
                Selected
              </Text>
            </View>
          </View>

          <View className="w-full gap-3">
            <View className="flex-row items-center justify-between gap-2">
              <Text variant="small" className="text-muted-foreground">
                {selectedSeats.length} of {MAX_SEATS} selected
              </Text>
              {selectedSeats.length > 0 ? (
                <Text variant="small" className="font-semibold">
                  ${totalPrice.toFixed(2)}
                </Text>
              ) : null}
            </View>

            {selectedSeats.length > 0 ? (
              <Text variant="small" className="text-muted-foreground">
                Seats: {selectedSeats.join(', ')}
              </Text>
            ) : null}

            {notice ? (
              <Text variant="small" className="text-destructive">
                {notice}
              </Text>
            ) : null}

            {submitError ? (
              <Text variant="small" className="text-destructive">
                {submitError}
              </Text>
            ) : null}

            <Button
              size="lg"
              className="w-full"
              disabled={selectedSeats.length === 0 || isSubmitting}
              onPress={handleCreateOrder}>
              <Text>{isSubmitting ? 'Reserving...' : 'Reserve seats'}</Text>
            </Button>
          </View>
        </>
      )}
    </View>
  );
}
