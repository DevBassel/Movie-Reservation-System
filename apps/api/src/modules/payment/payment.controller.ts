import { Body, Controller, Headers, Post, Req } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { PaymentService } from './payment.service';
import type { NodeRequest } from '@nestjs/platform-node';
import { CreatePaymentDto } from './dtos/create-payment.dto';
import type { AuthRequest } from 'src/modules/auth/interfaces/auth-request.interface';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('pay')
  pay(@Body() payload: CreatePaymentDto, @Req() req: AuthRequest) {
    return this.paymentService.pay(payload.orderId, req.user);
  }

  @Public()
  @Post('webhook')
  confirm(
    @Req() req: RawBodyRequest<NodeRequest>,
    @Headers('stripe-signature') sin: string,
  ) {
    return this.paymentService.webhook(req, sin);
  }
}
