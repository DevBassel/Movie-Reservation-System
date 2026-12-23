import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class CreateReservatDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  movieId: number;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  seats: number;
}
