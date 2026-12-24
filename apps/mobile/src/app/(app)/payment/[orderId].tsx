import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';

import { PaymentScreen, type PaymentOrderMeta } from '@/components/payment/payment-screen';
import type { OrderStatus } from '@/types/order';

const ORDER_STATUSES: OrderStatus[] = ['pending', 'failed', 'canceled', 'successed'];

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseSeatLabels(value: string | undefined): string[] {
  if (!value) return [];

  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.every((label) => typeof label === 'string')
      ? parsed
      : [];
  } catch {
    return [];
  }
}

function buildInitialOrder(
  raw: Record<string, string | string[] | undefined>,
): PaymentOrderMeta | null {
  const orderId = firstParam(raw.orderId);
  if (!orderId || !/^\d+$/.test(orderId)) return null;

  const total = Number(firstParam(raw.total));
  const seats = Number(firstParam(raw.seats));
  const statusParam = firstParam(raw.status);
  const status = ORDER_STATUSES.includes(statusParam as OrderStatus)
    ? (statusParam as OrderStatus)
    : 'pending';

  return {
    id: Number(orderId),
    movieId: Number(firstParam(raw.movieId)) || undefined,
    movieTitle: firstParam(raw.movieTitle) || undefined,
    seats: Number.isFinite(seats) && seats > 0 ? seats : 0,
    seatLabels: parseSeatLabels(firstParam(raw.seatLabels)),
    total: Number.isFinite(total) ? total : 0,
    status,
    expiresAt: firstParam(raw.expiresAt) || null,
    createdAt: firstParam(raw.createdAt) || undefined,
  };
}

export default function PaymentRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    orderId?: string | string[];
    movieId?: string | string[];
    movieTitle?: string | string[];
    seats?: string | string[];
    seatLabels?: string | string[];
    total?: string | string[];
    status?: string | string[];
    expiresAt?: string | string[];
    createdAt?: string | string[];
  }>();

  const rawOrderId = firstParam(params.orderId);
  const orderId = rawOrderId && /^\d+$/.test(rawOrderId) ? Number(rawOrderId) : null;

  const initialOrder = useMemo(
    () =>
      buildInitialOrder({
        orderId: params.orderId,
        movieId: params.movieId,
        movieTitle: params.movieTitle,
        seats: params.seats,
        seatLabels: params.seatLabels,
        total: params.total,
        status: params.status,
        expiresAt: params.expiresAt,
        createdAt: params.createdAt,
      }),
    [
      params.orderId,
      params.movieId,
      params.movieTitle,
      params.seats,
      params.seatLabels,
      params.total,
      params.status,
      params.expiresAt,
      params.createdAt,
    ],
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  };

  return (
    <PaymentScreen
      key={orderId ?? 'invalid'}
      orderId={orderId}
      initialOrder={initialOrder}
      onBack={handleBack}
    />
  );
}
