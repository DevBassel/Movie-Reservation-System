import { Controller, Get, Param, Req } from '@nestjs/common';
import { ReservatService } from './reservat.service';
import type { AuthRequest } from 'src/modules/auth/interfaces/auth-request.interface';

@Controller('reservat')
export class ReservatController {
  constructor(private readonly reservatService: ReservatService) {}

  @Get()
  findAll(@Req() req: AuthRequest) {
    return this.reservatService.findAll(req.user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: AuthRequest) {
    return this.reservatService.findOne(id, req.user);
  }
}
