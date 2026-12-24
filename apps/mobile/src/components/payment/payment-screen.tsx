import { ArrowLeft, CreditCard, RefreshCw } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { ordersApi, paymentsApi, toApiError } from '@/api';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { env } from '@/config/env';
import { formatShowtime } from '@/lib/format';
import { getStripeModule, useStripeActions } from '@/lib/stripe';
import { cn } from '@/lib/utils';
import type { OrderDetails, OrderStatus } from '@/types/order';

export type PaymentOrderMeta = {
  id: number;
  movieId?: number;
  movieTitle?: string;
  seats: number;
  seatLabels: string[];
  total: number;
  status: OrderStatus;
  expiresAt: string | null;
  createdAt?: string;
};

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

function toOrderMeta(details: OrderDetails, fallback?: PaymentOrderMeta | null): PaymentOrderMeta {
  return {
    id: details.id,
    movieId: details.movieId,
    movieTitle: details.movie?.title ?? fallback?.movieTitle,
    seats: details.seats,
    seatLabels: details.seatLabels ?? [],
    total: Number(details.total),
    status: details.status,
    expiresAt: details.expiresAt ?? null,
    createdAt: details.createdAt,
  };
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(Math.floor(ms / 1000), 0);
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-start justify-between gap-4">
      <Text variant="small" className="text-muted-foreground">
        {label}
      </Text>
      <Text variant="small" className="flex-1 text-right font-medium">
        {value}
      </Text>
    </View>
  );
}

export function PaymentScreen({
  orderId,
  initialOrder,
  onBack,
}: {
  orderId: number | null;
  initialOrder: PaymentOrderMeta | null;
  onBack: () => void;
}) {
  const [order, setOrder] = useState<PaymentOrderMeta | null>(initialOrder);
  const [isLoading, setIsLoading] = useState(initialOrder === null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const stripeActions = useStripeActions();

  const applyDetails = useCallback((details: OrderDetails) => {
    setOrder((current) => toOrderMeta(details, current));
    if (details.status !== 'pending') {
      setAwaitingConfirmation(false);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (orderId === null) return;

    const controller = new AbortController();

    ordersApi
      .getById(orderId, controller.signal)
      .then((details) => {
        if (controller.signal.aborted) return;
        applyDetails(details);
        setLoadError(null);
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(toApiError(requestError).message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [orderId, initialOrder, applyDetails]);

  useEffect(() => {
    if (!awaitingConfirmation || orderId === null) return;

    const timer = setInterval(() => {
      ordersApi
        .getById(orderId)
        .then((details) => applyDetails(details))
        .catch(() => {});
    }, 2500);

    return () => clearInterval(timer);
  }, [awaitingConfirmation, orderId, applyDetails]);

  const refreshOrder = async () => {
    if (orderId === null) return;

    setIsRefreshing(true);
    try {
      const details = await ordersApi.getById(orderId);
      applyDetails(details);
      setLoadError(null);
    } catch (requestError: unknown) {
      setLoadError(toApiError(requestError).message);
    } finally {
      setIsRefreshing(false);
    }
  };

  const stripeModule = getStripeModule();
  const stripeConfigured = Boolean(env.stripePk);
  const stripeReady = Boolean(stripeModule && stripeConfigured);
  const stripeHint = !stripeModule
    ? 'Stripe payments need an iOS/Android development build (not Expo Go or web).'
    : !stripeConfigured
      ? 'Set EXPO_PUBLIC_STRIPE_PK in apps/mobile/.env to enable payments.'
      : null;

  const expiresAtMs =
    order?.expiresAt && !Number.isNaN(new Date(order.expiresAt).getTime())
      ? new Date(order.expiresAt).getTime()
      : null;
  const remainingMs = expiresAtMs !== null ? Math.max(expiresAtMs - now, 0) : null;
  const isExpired = expiresAtMs !== null && expiresAtMs <= now && order?.status === 'pending';
  const displayStatus: DisplayStatus | null = order ? (isExpired ? 'expired' : order.status) : null;
  const canPay = Boolean(
    order &&
    stripeReady &&
    stripeActions &&
    !isPaying &&
    !awaitingConfirmation &&
    (displayStatus === 'pending' || displayStatus === 'failed'),
  );

  const handlePay = async () => {
    if (!order || !canPay || !stripeActions) return;

    setIsPaying(true);
    setPayError(null);

    try {
      const payment = await paymentsApi.pay(order.id);
      const { error: initError } = await stripeActions.initPaymentSheet({
        merchantDisplayName: 'Movie Reservation',
        paymentIntentClientSecret: payment.client_secret,
      });

      if (initError) {
        setPayError(initError.message);
        return;
      }

      const { error: presentError } = await stripeActions.presentPaymentSheet();
      if (presentError) {
        if (presentError.code !== 'Canceled') {
          setPayError(presentError.message);
        }
        return;
      }

      setAwaitingConfirmation(true);
      try {
        const details = await ordersApi.getById(order.id);
        applyDetails(details);
      } catch {
        // The polling effect will keep checking while confirmation is pending.
      }
    } catch (requestError: unknown) {
      setPayError(toApiError(requestError).message);
    } finally {
      setIsPaying(false);
    }
  };

  const statusMeta = displayStatus ? STATUS_META[displayStatus] : null;

  return (
    <Screen contentContainerClassName="gap-6 pt-4 pb-16">
      <View className="flex-row items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onPress={onBack}
          accessibilityLabel="Go back"
          className="rounded-full">
          <Icon as={ArrowLeft} className="text-foreground" />
        </Button>
        <Text variant="large" className="flex-1">
          Payment
        </Text>
      </View>

      {orderId === null ? (
        <Card className="gap-4 py-6">
          <CardHeader className="gap-2">
            <CardTitle>Order not found</CardTitle>
            <Text variant="muted">This payment link is invalid.</Text>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onPress={onBack}>
              <Text>Go back</Text>
            </Button>
          </CardContent>
        </Card>
      ) : isLoading && !order ? (
        <Card className="gap-4 py-6">
          <CardHeader className="gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent className="gap-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      ) : !order ? (
        <Card className="gap-4 py-6">
          <CardHeader className="gap-2">
            <CardTitle>Could not load order</CardTitle>
            <Text variant="muted">{loadError ?? 'Order not found'}</Text>
          </CardHeader>
          <CardContent className="flex-row gap-3">
            <Button variant="outline" className="flex-1" onPress={onBack}>
              <Text>Go back</Text>
            </Button>
            <Button className="flex-1" onPress={refreshOrder} disabled={isRefreshing}>
              <Text>{isRefreshing ? 'Loading...' : 'Try again'}</Text>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="gap-4 py-5">
            <CardHeader className="gap-2">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1 gap-1">
                  <Text variant="small" className="text-muted-foreground">
                    Order #{order.id}
                  </Text>
                  <CardTitle className="text-xl">{order.movieTitle ?? 'Movie tickets'}</CardTitle>
                </View>
                {statusMeta ? (
                  <Badge variant="outline" className={statusMeta.badgeClassName}>
                    <Text className={cn('text-xs font-medium', statusMeta.textClassName)}>
                      {statusMeta.label}
                    </Text>
                  </Badge>
                ) : null}
              </View>
            </CardHeader>
            <CardContent className="gap-3">
              <SummaryRow
                label="Seats"
                value={
                  order.seatLabels.length > 0
                    ? `${order.seats} · ${order.seatLabels.join(', ')}`
                    : String(order.seats)
                }
              />
              <SummaryRow label="Total" value={`$${order.total.toFixed(2)}`} />
              <SummaryRow
                label="Expires"
                value={
                  order.expiresAt
                    ? formatShowtime(order.expiresAt)
                    : displayStatus === 'successed'
                      ? 'Paid'
                      : '—'
                }
              />
              {displayStatus === 'pending' && remainingMs !== null ? (
                <SummaryRow label="Time remaining" value={formatCountdown(remainingMs)} />
              ) : null}
            </CardContent>
          </Card>

          {loadError ? (
            <Text variant="small" className="text-destructive">
              {loadError}
            </Text>
          ) : null}

          {displayStatus === 'successed' ? (
            <View className="border-success/40 bg-success/10 gap-1 rounded-md border p-3">
              <Text className="text-success font-semibold">Payment confirmed</Text>
              <Text variant="small" className="text-muted-foreground">
                Your seats {order.seatLabels.join(', ')} are reserved.
              </Text>
            </View>
          ) : null}

          {displayStatus === 'canceled' ? (
            <View className="border-destructive/40 bg-destructive/10 gap-1 rounded-md border p-3">
              <Text className="text-destructive font-semibold">Order canceled</Text>
              <Text variant="small" className="text-muted-foreground">
                This order can no longer be paid. Choose seats again to make a new order.
              </Text>
            </View>
          ) : null}

          {displayStatus === 'expired' ? (
            <View className="border-destructive/40 bg-destructive/10 gap-1 rounded-md border p-3">
              <Text className="text-destructive font-semibold">Payment window expired</Text>
              <Text variant="small" className="text-muted-foreground">
                This order can no longer be paid. Choose seats again to make a new order.
              </Text>
            </View>
          ) : null}

          {awaitingConfirmation && displayStatus === 'pending' ? (
            <View className="border-primary/40 bg-primary/10 gap-2 rounded-md border p-3">
              <View className="gap-1">
                <Text className="font-semibold">Payment submitted</Text>
                <Text variant="small" className="text-muted-foreground">
                  Confirming your reservation...
                </Text>
              </View>
              <Button variant="outline" size="sm" onPress={refreshOrder} disabled={isRefreshing}>
                <Icon as={RefreshCw} className="size-3.5" />
                <Text>{isRefreshing ? 'Refreshing...' : 'Refresh status'}</Text>
              </Button>
            </View>
          ) : null}

          {payError ? (
            <Text variant="small" className="text-destructive">
              {payError}
            </Text>
          ) : null}

          {stripeHint &&
          (displayStatus === 'pending' || displayStatus === 'failed') &&
          !awaitingConfirmation ? (
            <Text variant="small" className="text-warning">
              {stripeHint}
            </Text>
          ) : null}

          {displayStatus === 'pending' || displayStatus === 'failed' ? (
            <Button size="lg" className="w-full" disabled={!canPay} onPress={handlePay}>
              <Icon as={CreditCard} className="size-4" />
              <Text>{isPaying ? 'Opening payment...' : `Pay $${order.total.toFixed(2)}`}</Text>
            </Button>
          ) : (
            <Button variant="outline" size="lg" className="w-full" onPress={onBack}>
              <Text>Back to movie</Text>
            </Button>
          )}

          <Text variant="small" className="text-muted-foreground text-center">
            Payments are securely processed by Stripe.
          </Text>
        </>
      )}
    </Screen>
  );
}
