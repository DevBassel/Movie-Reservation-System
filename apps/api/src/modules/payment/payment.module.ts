import { forwardRef, Module } from '@nestjs/common';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { OrderModule } from '../order/order.module';
import { ReservatModule } from '../reservat/reservat.module';
import { PAYMENT_GATEWAY } from './interfaces/payment-gateway.interface';
import { StripePaymentGateway } from './stripe-payment.gateway';

@Module({
  imports: [forwardRef(() => OrderModule), ReservatModule],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    {
      provide: PAYMENT_GATEWAY,
      useClass: StripePaymentGateway,
    },
  ],
  exports: [PaymentService],
})
export class PaymentModule {}
