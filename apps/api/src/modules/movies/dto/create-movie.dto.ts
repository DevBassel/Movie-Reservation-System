import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNumber,
  IsString,
  Length,
  Min,
} from 'class-validator';

export class CreateMovieDto {
  @IsString()
  @Length(2, 32)
  title: string;

  @IsString()
  @Length(2, 255)
  discription: string;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  categoryId: number;

  @IsNumber()
  @Type(() => Number)
  price: number;

  @IsDateString()
  showtime: Date;

  @IsNumber()
  @Type(() => Number)
  seats: number;
}
