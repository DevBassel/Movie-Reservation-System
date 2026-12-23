import { Body, Controller, Headers, Post, Req } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { PaymentService } from './payment.service';
import type { NodeRequest } from '@nestjs/platform-node';
import { CreatePaymentDto } from './dtos/create-payment.dto';
import type { JwtPayload } from 'src/modules/auth/dto/jwt-payload.dto';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('pay')
  pay(@Body() payload: CreatePaymentDto, @CurrentUser() user: JwtPayload) {
    return this.paymentService.pay(payload.orderId, user);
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
