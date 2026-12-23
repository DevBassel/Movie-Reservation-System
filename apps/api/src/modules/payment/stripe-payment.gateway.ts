import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';
import type {
  CreatePaymentIntentInput,
  PaymentGateway,
  PaymentIntentResult,
  PaymentRefundResult,
} from './interfaces/payment-gateway.interface';

@Injectable()
export class StripePaymentGateway implements PaymentGateway {
  private readonly stripe = new Stripe(process.env.STRIPE_SK);

  async createPaymentIntent(
    input: CreatePaymentIntentInput,
    idempotencyKey: string,
  ): Promise<PaymentIntentResult> {
    const intent = await this.stripe.paymentIntents.create(
      {
        payment_method_types: ['card'],
        amount: input.amount,
        currency: input.currency,
        metadata: input.metadata,
      },
      { idempotencyKey },
    );

    return this.mapIntent(intent);
  }

  async retrievePaymentIntent(paymentId: string): Promise<PaymentIntentResult> {
    const intent = await this.stripe.paymentIntents.retrieve(paymentId);
    return this.mapIntent(intent);
  }

  async cancelPaymentIntent(paymentId: string): Promise<PaymentIntentResult> {
    const intent = await this.stripe.paymentIntents.cancel(paymentId);
    return this.mapIntent(intent);
  }

  async refundPayment(
    paymentId: string,
    idempotencyKey?: string,
  ): Promise<PaymentRefundResult> {
    const refund = await this.stripe.refunds.create(
      { payment_intent: paymentId },
      idempotencyKey ? { idempotencyKey } : undefined,
    );

    return {
      status: refund.status,
      paymentId: refund.payment_intent as string,
      amount: refund.amount,
    };
  }

  constructWebhookEvent(rawBody: Buffer, signature: string): Stripe.Event {
    return this.stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SK,
    );
  }

  private mapIntent(intent: Stripe.PaymentIntent): PaymentIntentResult {
    return {
      id: intent.id,
      amount: intent.amount,
      currency: intent.currency,
      client_secret: intent.client_secret,
      status: intent.status,
      metadata: intent.metadata,
    };
  }
}
