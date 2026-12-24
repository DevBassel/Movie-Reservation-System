import { useRouter } from 'expo-router';
import { CalendarClock, CreditCard, Ticket } from 'lucide-react-native';
import { View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatDate, formatShowtime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { OrderStatus, PaginatedOrders } from '@/types/order';

import { TicketPoster } from './ticket-poster';

type OrderItem = PaginatedOrders['data'][number];
type DisplayStatus = OrderStatus | 'expired';

const STATUS_META: Record<
  DisplayStatus,
  { label: string; badgeClassName: string; textClassName: string }
> = {
  pending: {
    label: 'Pending payment',
    badgeClassName: 'border-warning/40 bg-warning/10',
    textClassName: 'text-warning',
  },
  failed: {
    label: 'Payment failed',
    badgeClassName: 'border-destructive/40 bg-destructive/10',
    textClassName: 'text-destructive',
  },
  canceled: {
    label: 'Canceled',
    badgeClassName: 'border-destructive/40 bg-destructive/10',
    textClassName: 'text-destructive',
  },
  successed: {
    label: 'Paid',
    badgeClassName: 'border-success/40 bg-success/10',
    textClassName: 'text-success',
  },
  expired: {
    label: 'Expired',
    badgeClassName: 'border-destructive/40 bg-destructive/10',
    textClassName: 'text-destructive',
  },
};

function getDisplayStatus(order: OrderItem): DisplayStatus {
  if (order.status === 'pending' || order.status === 'failed') {
    const expiresAt = order.expiresAt ? new Date(order.expiresAt).getTime() : null;
    if (expiresAt !== null && !Number.isNaN(expiresAt) && expiresAt <= Date.now()) {
      return 'expired';
    }
  }
  return order.status;
}

export function OrderCard({ order }: { order: OrderItem }) {
  const router = useRouter();
  const movie = order.movie;
  const poster = movie?.poster;
  const status = getDisplayStatus(order);
  const statusMeta = STATUS_META[status];
  const seatLabels = order.seatLabels ?? [];
  const canPay = status === 'pending' || status === 'failed';

  const handlePay = () => {
    router.push({
      pathname: '/payment/[orderId]',
      params: {
        orderId: String(order.id),
        movieId: String(order.movieId),
        movieTitle: movie?.title ?? '',
        seats: String(order.seats),
        seatLabels: JSON.stringify(seatLabels),
        total: String(order.total),
        status: order.status,
        expiresAt: order.expiresAt ?? '',
        createdAt: order.createdAt,
      },
    });
  };

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <View className="flex-row">
        <TicketPoster
          key={poster?.url ?? poster?.lowUrl ?? movie?.id ?? order.id}
          lowUri={poster?.lowUrl}
          highUri={poster?.url}
        />

        <View className="flex-1 gap-2 p-4">
          <View className="flex-row items-center justify-between gap-2">
            <Text variant="small" className="text-muted-foreground">
              Order #{order.id}
            </Text>
            <Badge variant="outline" className={statusMeta.badgeClassName}>
              <Text className={cn('text-xs font-medium', statusMeta.textClassName)}>
                {statusMeta.label}
              </Text>
            </Badge>
          </View>

          <Text variant="h4" numberOfLines={2}>
            {movie?.title ?? `Order #${order.id}`}
          </Text>

          {movie?.showtime ? (
            <View className="flex-row items-center gap-2">
              <Icon as={CalendarClock} className="text-muted-foreground size-4" />
              <Text variant="small" className="text-muted-foreground flex-1" numberOfLines={1}>
                {formatShowtime(movie.showtime)}
              </Text>
            </View>
          ) : null}

          <View className="flex-row items-center gap-2">
            <Icon as={Ticket} className="text-muted-foreground size-4" />
            <Text variant="small" className="flex-1" numberOfLines={2}>
              {order.seats} {order.seats === 1 ? 'seat' : 'seats'}
              {seatLabels.length > 0 ? ` · ${seatLabels.join(', ')}` : ''}
            </Text>
          </View>

          <View className="mt-auto flex-row items-center justify-between gap-2">
            <Text variant="small" className="text-muted-foreground">
              {formatDate(order.createdAt)}
            </Text>
            <Text className="font-semibold">${Number(order.total).toFixed(2)}</Text>
          </View>
        </View>
      </View>

      {canPay ? (
        <CardContent className="border-border border-t px-4 py-3">
          <Button size="sm" onPress={handlePay}>
            <Icon as={CreditCard} className="text-primary-foreground size-4" />
            <Text>Complete payment</Text>
          </Button>
        </CardContent>
      ) : null}
    </Card>
  );
}
