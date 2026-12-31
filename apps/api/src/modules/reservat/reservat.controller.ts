import {
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { SetRoles } from '../auth/decorators/role.decorator';
import { RoleType } from '../auth/enums/roleType.enum';
import { RoleGuard } from '../auth/guards/role.guard';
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

  @Get('admin')
  @UseGuards(RoleGuard)
  @SetRoles(RoleType.ADMIN)
  findAllForAdmin(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.reservatService.findAllForAdmin(page, limit);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.reservatService.findOne(id, user);
  }
}
