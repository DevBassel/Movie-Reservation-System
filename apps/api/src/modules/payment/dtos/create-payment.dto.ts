import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class CreatePaymentDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  orderId: number;
}
