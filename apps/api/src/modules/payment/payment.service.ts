import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  forwardRef,
  GoneException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { NodeRequest } from '@nestjs/platform-node';
import type Stripe from 'stripe';
import { OrderService } from '../order/order.service';
import { JwtPayload } from '../auth/dto/jwt-payload.dto';
import { OrderStatus } from '../order/enums/order-status.enum';
import { ReservatService } from '../reservat/reservat.service';
import { EmailsService } from '../emails/emails.service';
import { SucccessPaymentTemp } from '../emails/templates';
import { PAYMENT_GATEWAY } from './interfaces/payment-gateway.interface';
import type {
  PaymentGateway,
  PaymentIntentResult,
} from './interfaces/payment-gateway.interface';

@Injectable()
export class PaymentService {
  constructor(
    @Inject(forwardRef(() => OrderService))
    private readonly orderService: OrderService,
    private readonly reservatService: ReservatService,
    private readonly emailsService: EmailsService,
    @Inject(PAYMENT_GATEWAY)
    private readonly paymentGateway: PaymentGateway,
  ) {}

  async pay(orderId: number, user: JwtPayload) {
    const order = await this.orderService.findOne(orderId, user.id);
    if (order.status === OrderStatus.SUCCESSED)
      throw new BadRequestException('this order already payed');
    if (order.status === OrderStatus.CANCELED)
      throw new BadRequestException('this order is canceled');

    if (!order.expiresAt || new Date(order.expiresAt).getTime() <= Date.now())
      throw new GoneException('order expired');

    if (order.paymentId) {
      const existing = await this.paymentGateway.retrievePaymentIntent(
        order.paymentId,
      );

      if (
        existing.metadata.orderId !== String(order.id) ||
        existing.metadata.userId !== String(user.id)
      )
        throw new BadRequestException('payment does not belong to this order');

      if (existing.status === 'succeeded') {
        // Webhook may have been lost; fulfill idempotently before rejecting.
        await this.successPaymentHandel(existing.metadata);
        throw new BadRequestException('this order already payed');
      }
      if (existing.status === 'canceled')
        throw new BadRequestException('this payment is canceled');

      return this.formatPayment(existing);
    }

    const intent = await this.paymentGateway.createPaymentIntent(
      {
        amount: Math.round(order.total * 100),
        currency: 'usd',
        metadata: {
          orderId: String(orderId),
          userId: String(user.id),
          email: user.email,
        },
      },
      `payment-intent-${orderId}`,
    );

    await this.orderService.attachPayment(order.id, intent.id);

    return this.formatPayment(intent);
  }

  async cancelPayment(paymentId: string) {
    if (!paymentId) throw new BadRequestException('payment id is required');

    const intent = await this.paymentGateway.retrievePaymentIntent(paymentId);

    if (intent.status === 'succeeded') {
      const refund = await this.paymentGateway.refundPayment(
        paymentId,
        `refund-${paymentId}`,
      );
      if (refund.status !== 'succeeded' && refund.status !== 'pending')
        throw new BadGatewayException('payment refund was not accepted');
      return refund;
    }

    if (intent.status === 'canceled') return null;

    return this.paymentGateway.cancelPaymentIntent(paymentId);
  }

  async webhook(req: RawBodyRequest<NodeRequest>, sin: string) {
    let event: Stripe.Event;
    try {
      event = this.paymentGateway.constructWebhookEvent(req.rawBody, sin);
    } catch (err) {
      console.log(`Webhook signature verification failed.`, err.message);
      throw new BadRequestException('invalid stripe signature');
    }

    const dataObject = event.data.object;
    if (!('metadata' in dataObject)) return;

    const metadata = dataObject.metadata ?? {};
    const orderId = Number(metadata.orderId);
    if (!Number.isInteger(orderId) || orderId <= 0) return;

    switch (event.type) {
      case 'payment_intent.canceled':
        console.log('payment is cnaceled');
        await this.ignoreStaleOrderEvent(() =>
          this.orderService.markCanceled(orderId),
        );
        break;

      case 'payment_intent.payment_failed':
        await this.ignoreStaleOrderEvent(() =>
          this.orderService.markFailed(orderId),
        );
        break;

      case 'payment_intent.succeeded':
        await this.successPaymentHandel(metadata);
        break;
      default:
        console.log(`Unhandled event type ${event.type}`);
    }
  }

  private async successPaymentHandel(metadata: Stripe.Metadata) {
    console.log('payment is succeeded');
    const orderId = Number(metadata.orderId);
    const userId = Number(metadata.userId ?? metadata.userID);
    if (
      !Number.isInteger(orderId) ||
      orderId <= 0 ||
      !Number.isInteger(userId) ||
      userId <= 0
    ) {
      throw new BadRequestException('invalid payment metadata');
    }

    const order = await this.orderService.findOne(orderId, userId);

    // Stripe retries webhooks; skip if this order was already fulfilled.
    if (order.status === OrderStatus.SUCCESSED) return;
    if (order.status === OrderStatus.CANCELED) {
      if (order.paymentId) await this.cancelPayment(order.paymentId);
      return;
    }

    // Payment completed after the 10-minute window: cancel the order and refund.
    if (!order.expiresAt || new Date(order.expiresAt).getTime() <= Date.now()) {
      try {
        await this.orderService.markCanceled(order.id);
      } catch (error) {
        if (
          error instanceof NotFoundException ||
          error instanceof ConflictException
        )
          return;
        throw error;
      }
      if (order.paymentId) await this.cancelPayment(order.paymentId);
      return;
    }

    const reservat = await this.reservatService.create(
      {
        movieId: order.movieId,
        seatLabels: order.seatLabels ?? [],
      },
      userId,
    );

    try {
      await this.orderService.markSucceeded(order.id, reservat.id);
    } catch (error) {
      await this.reservatService.remove(reservat.id, userId);
      throw error;
    }

    this.emailsService.sendEmail({
      to: metadata.email,
      subject: 'success payment',
      html: SucccessPaymentTemp(
        metadata.orderId,
        reservat.movieId,
        reservat.seats,
        reservat.seatLabels,
      ),
    });
  }

  private async ignoreStaleOrderEvent(action: () => Promise<void>) {
    try {
      await action();
    } catch (error) {
      if (
        !(error instanceof NotFoundException) &&
        !(error instanceof ConflictException)
      )
        throw error;
    }
  }

  private formatPayment(intent: PaymentIntentResult) {
    return {
      paymentId: intent.id,
      amount: intent.amount,
      client_secret: intent.client_secret,
    };
  }
}
