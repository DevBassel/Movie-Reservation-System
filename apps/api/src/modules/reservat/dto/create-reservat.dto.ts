import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsInt,
  IsString,
  Matches,
  Min,
} from 'class-validator';
import { SEAT_LABEL_PATTERN } from '../../movies/utils/seat-layout';

export class CreateReservatDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  movieId: number;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsString({ each: true })
  @Matches(SEAT_LABEL_PATTERN, { each: true })
  seatLabels: string[];
}
