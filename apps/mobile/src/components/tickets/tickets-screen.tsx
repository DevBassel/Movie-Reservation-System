import { Receipt, Ticket, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ordersApi, reservatsApi } from '@/api';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

import { OrderCard } from './order-card';
import { ReservationCard } from './reservation-card';
import { TicketCardSkeleton } from './ticket-card-skeleton';
import { usePaginatedList, type PaginatedListResult } from './use-paginated-list';

type TicketTab = 'tickets' | 'orders';

const TABS: { id: TicketTab; label: string; icon: LucideIcon }[] = [
  { id: 'tickets', label: 'Tickets', icon: Ticket },
  { id: 'orders', label: 'Orders', icon: Receipt },
];

const SKELETON_CARDS = [0, 1, 2];

function ListStateCard({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Card className="gap-4 py-6">
      <CardHeader className="gap-3">
        <View className="bg-secondary size-12 items-center justify-center rounded-full">
          <Icon as={icon} className="text-primary size-6" />
        </View>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {actionLabel && onAction ? (
        <View className="px-6">
          <Button onPress={onAction}>
            <Text>{actionLabel}</Text>
          </Button>
        </View>
      ) : null}
    </Card>
  );
}

function ListSection<T>({
  list,
  icon,
  itemNoun,
  emptyTitle,
  emptyDescription,
  renderItem,
}: {
  list: PaginatedListResult<T>;
  icon: LucideIcon;
  itemNoun: string;
  emptyTitle: string;
  emptyDescription: string;
  renderItem: (item: T, index: number) => React.ReactNode;
}) {
  const { items, total, isLoading, isLoadingMore, error, retry, loadMore } = list;
  const canLoadMore = !isLoading && items.length < total;

  return (
    <>
      {!isLoading && !error ? (
        <Text variant="muted">
          {total} {total === 1 ? itemNoun : `${itemNoun}s`}
        </Text>
      ) : null}

      {isLoading ? (
        <View className="gap-4" accessible accessibilityLabel={`Loading ${itemNoun}s`}>
          {SKELETON_CARDS.map((item) => (
            <TicketCardSkeleton key={item} />
          ))}
        </View>
      ) : error && items.length === 0 ? (
        <ListStateCard
          icon={icon}
          title={`Could not load ${itemNoun}s`}
          description={error}
          actionLabel="Try again"
          onAction={retry}
        />
      ) : items.length === 0 ? (
        <ListStateCard icon={icon} title={emptyTitle} description={emptyDescription} />
      ) : (
        <View className="gap-4">
          {items.map(renderItem)}

          {error ? (
            <View className="items-center gap-2">
              <Text variant="muted" className="text-center">
                {error}
              </Text>
              <Button variant="outline" size="sm" onPress={retry}>
                <Text>Retry</Text>
              </Button>
            </View>
          ) : null}

          {isLoadingMore ? (
            <TicketCardSkeleton />
          ) : canLoadMore ? (
            <Button variant="outline" onPress={() => void loadMore()}>
              <Text>Load more</Text>
            </Button>
          ) : null}

          {!canLoadMore && items.length > 0 && !error ? (
            <Text variant="muted" className="text-center">
              {"You've reached the end of the list."}
            </Text>
          ) : null}
        </View>
      )}
    </>
  );
}

export function TicketsScreen() {
  const [tab, setTab] = useState<TicketTab>('tickets');
  const reservations = usePaginatedList(reservatsApi.list);
  const orders = usePaginatedList(ordersApi.list);
  const activeIsRefreshing = tab === 'tickets' ? reservations.isRefreshing : orders.isRefreshing;

  const handleRefresh = () => {
    if (tab === 'tickets') {
      void reservations.refresh();
      return;
    }
    void orders.refresh();
  };

  return (
    <Screen refreshing={activeIsRefreshing} onRefresh={handleRefresh}>
      <View className="gap-1.5">
        <Text variant="h1" className="text-left">
          Tickets
        </Text>
        <Text variant="muted" className="text-base">
          Your reservations and order history.
        </Text>
      </View>

      <View className="bg-muted flex-row rounded-lg p-1">
        {TABS.map((item) => {
          const isActive = tab === item.id;
          return (
            <Pressable
              key={item.id}
              role="tab"
              accessibilityState={{ selected: isActive }}
              onPress={() => setTab(item.id)}
              className={cn(
                'flex-1 flex-row items-center justify-center gap-2 rounded-md py-2',
                isActive ? 'bg-primary' : 'active:bg-accent',
              )}>
              <Icon
                as={item.icon}
                className={cn(
                  'size-4',
                  isActive ? 'text-primary-foreground' : 'text-muted-foreground',
                )}
              />
              <Text
                className={cn(
                  'text-sm font-semibold',
                  isActive ? 'text-primary-foreground' : 'text-muted-foreground',
                )}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'tickets' ? (
        <ListSection
          list={reservations}
          icon={Ticket}
          itemNoun="ticket"
          emptyTitle="No tickets yet"
          emptyDescription="Paid reservations will appear here after successful payment."
          renderItem={(reservation) => (
            <ReservationCard key={reservation.id} reservation={reservation} />
          )}
        />
      ) : (
        <ListSection
          list={orders}
          icon={Receipt}
          itemNoun="order"
          emptyTitle="No orders yet"
          emptyDescription="Orders you create will appear here with their payment status."
          renderItem={(order) => <OrderCard key={order.id} order={order} />}
        />
      )}
    </Screen>
  );
}
