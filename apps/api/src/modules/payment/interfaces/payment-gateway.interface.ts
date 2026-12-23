import type Stripe from 'stripe';

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface PaymentIntentMetadata {
  orderId: string;
  userId: string;
  email: string;
  [key: string]: string;
}

export interface CreatePaymentIntentInput {
  amount: number;
  currency: string;
  metadata: PaymentIntentMetadata;
}

export interface PaymentIntentResult {
  id: string;
  amount: number;
  currency: string;
  client_secret: string | null;
  status: Stripe.PaymentIntent.Status;
  metadata: Stripe.Metadata;
}

export interface PaymentRefundResult {
  status: string | null;
  paymentId: string;
  amount: number;
}

export interface PaymentGateway {
  createPaymentIntent(
    input: CreatePaymentIntentInput,
    idempotencyKey: string,
  ): Promise<PaymentIntentResult>;
  retrievePaymentIntent(paymentId: string): Promise<PaymentIntentResult>;
  cancelPaymentIntent(paymentId: string): Promise<PaymentIntentResult>;
  refundPayment(
    paymentId: string,
    idempotencyKey?: string,
  ): Promise<PaymentRefundResult>;
  constructWebhookEvent(rawBody: Buffer, signature: string): Stripe.Event;
}
