import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ReservatService } from './reservat.service';
import type { JwtPayload } from 'src/modules/auth/dto/jwt-payload.dto';

@Controller('reservat')
export class ReservatController {
  constructor(private readonly reservatService: ReservatService) {}

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.reservatService.findAll(user);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.reservatService.findOne(id, user);
  }
}
