import {
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ReservatService } from './reservat.service';
import type { JwtPayload } from 'src/modules/auth/dto/jwt-payload.dto';

@Controller('reservat')
export class ReservatController {
  constructor(private readonly reservatService: ReservatService) {}

  @Get()
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.reservatService.findAll(user, page, limit);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.reservatService.findOne(id, user);
  }
}
