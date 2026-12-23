import { forwardRef, Module } from '@nestjs/common';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { OrderExpiryService } from './order-expiry.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from './entities/order.entity';
import { PaymentModule } from '../payment/payment.module';
import { ReservatModule } from '../reservat/reservat.module';
import { MediaModule } from '../media/media.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order]),
    forwardRef(() => PaymentModule),
    ReservatModule,
    MediaModule,
  ],
  controllers: [OrderController],
  providers: [OrderService, OrderExpiryService],
  exports: [OrderService],
})
export class OrderModule {}
