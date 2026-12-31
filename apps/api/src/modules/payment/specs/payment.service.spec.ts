import {
  BadGatewayException,
  BadRequestException,
  GoneException,
} from '@nestjs/common';
import { TestingModule } from '@nestjs/testing';
import { PaymentService } from '../payment.service';
import { RootTestingModule } from 'test/utils/root-test.module.spec';
import { JwtPayload } from '../../auth/dto/jwt-payload.dto';
import { OrderService } from '../../order/order.service';
import { OrderStatus } from '../../order/enums/order-status.enum';
import { ReservatService } from '../../reservat/reservat.service';
import { EmailsService } from '../../emails/emails.service';
import { PAYMENT_GATEWAY } from '../interfaces/payment-gateway.interface';
import type { PaymentGateway } from '../interfaces/payment-gateway.interface';
import type { RawBodyRequest } from '@nestjs/common';
import type { NodeRequest } from '@nestjs/platform-node';

const USER: JwtPayload = {
  id: 1,
  name: 'bassel',
  email: 'bassel@gmail.com',
  role: 'user',
};
describe('PaymentService', () => {
  let service: PaymentService;
  let orderService: OrderService;
  let reservatService: ReservatService;
  let paymentGateway: PaymentGateway;
  let emailsService: EmailsService;

  beforeEach(async () => {
    const module: TestingModule = await RootTestingModule();
    service = module.get<PaymentService>(PaymentService);
    orderService = module.get<OrderService>(OrderService);
    reservatService = module.get<ReservatService>(ReservatService);
    paymentGateway = module.get<PaymentGateway>(PAYMENT_GATEWAY);
    emailsService = module.get<EmailsService>(EmailsService);
    jest.spyOn(emailsService, 'sendEmail').mockImplementation(() => undefined);
  });

  it('payment service should be defined', () => {
    expect(service).toBeDefined();
  });

  it('create payment intent should be defiend', async () => {
    const result = {
      paymentId: 'pi_ksjxmx.',
      amount: 10000,
      client_secret: 'client_secret',
    };
    jest.spyOn(service, 'pay').mockResolvedValue(result);
    expect(await service.pay(1, USER)).toBe(result);
  });

  it('rejects paying an expired order', async () => {
    jest.spyOn(orderService, 'findOne').mockResolvedValue({
      id: 1,
      movieId: 2,
      userId: USER.id,
      status: OrderStatus.PENDING,
      expiresAt: new Date(Date.now() - 60 * 1000),
      paymentId: null,
    } as any);

    await expect(service.pay(1, USER)).rejects.toBeInstanceOf(GoneException);
  });

  it('fulfills pending order when retried payment intent already succeeded', async () => {
    jest.spyOn(orderService, 'findOne').mockResolvedValue({
      id: 1,
      movieId: 2,
      userId: USER.id,
      status: OrderStatus.PENDING,
      expiresAt: new Date(Date.now() + 60 * 1000),
      paymentId: 'pi_succeeded',
      seatLabels: ['A1'],
    } as any);
    jest.spyOn(paymentGateway, 'retrievePaymentIntent').mockResolvedValue({
      id: 'pi_succeeded',
      amount: 1000,
      currency: 'usd',
      client_secret: 'secret',
      status: 'succeeded',
      metadata: { orderId: '1', userId: String(USER.id), email: USER.email },
    });
    const createReservat = jest
      .spyOn(reservatService, 'create')
      .mockResolvedValue({
        id: 9,
        movieId: 2,
        seats: 1,
        seatLabels: ['A1'],
      } as any);
    const markSucceeded = jest
      .spyOn(orderService, 'markSucceeded')
      .mockResolvedValue();

    await expect(service.pay(1, USER)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(createReservat).toHaveBeenCalled();
    expect(markSucceeded).toHaveBeenCalledWith(1, 9);
  });

  it.each(['succeeded', 'pending', 'failed', 'canceled'])(
    'checks the %s refund result before completing cancellation',
    async (status) => {
      const paymentId = 'pi_paid';
      jest.spyOn(paymentGateway, 'retrievePaymentIntent').mockResolvedValue({
        id: paymentId,
        amount: 1000,
        currency: 'usd',
        client_secret: null,
        status: 'succeeded',
        metadata: {},
      });
      const refund = { status, paymentId, amount: 1000 };
      const refundPayment = jest
        .spyOn(paymentGateway, 'refundPayment')
        .mockResolvedValue(refund);

      const result = service.cancelPayment(paymentId);
      if (status === 'failed' || status === 'canceled')
        await expect(result).rejects.toBeInstanceOf(BadGatewayException);
      else await expect(result).resolves.toEqual(refund);
      expect(refundPayment).toHaveBeenCalledWith(paymentId, 'refund-pi_paid');
    },
  );

  it('payment web hook should be defiend', async () => {
    const req = {
      rawBody: Buffer.from([]),
    } as RawBodyRequest<NodeRequest>;
    jest.spyOn(service, 'webhook').mockResolvedValue();
    expect(service.webhook(req, 'sig'));
  });
});
