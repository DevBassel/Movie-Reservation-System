import { Type } from 'class-transformer';
import { IsInt, IsUUID, Min } from 'class-validator';

export class CreateReservatDto {
  @IsUUID()
  movieId: string;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  seats: number;
}
