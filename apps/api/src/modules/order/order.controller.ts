import {
  Controller,
  Get,
  Patch,
  Post,
  Body,
  Param,
  Delete,
  Query,
  DefaultValuePipe,
  ParseEnumPipe,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { SetRoles } from '../auth/decorators/role.decorator';
import { RoleType } from '../auth/enums/roleType.enum';
import { RoleGuard } from '../auth/guards/role.guard';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus } from './enums/order-status.enum';
import type { JwtPayload } from 'src/modules/auth/dto/jwt-payload.dto';

@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  create(
    @Body() createOrderDto: CreateOrderDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.orderService.create(createOrderDto, user);
  }

  @Get()
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.orderService.findAll(user, page, limit);
  }

  @Get('admin')
  @UseGuards(RoleGuard)
  @SetRoles(RoleType.ADMIN)
  findAllForAdmin(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('status', new ParseEnumPipe(OrderStatus, { optional: true }))
    status?: OrderStatus,
  ) {
    return this.orderService.findAllForAdmin(page, limit, status);
  }

  @Patch('admin/:id/cancel')
  @UseGuards(RoleGuard)
  @SetRoles(RoleType.ADMIN)
  cancelForAdmin(@Param('id', ParseIntPipe) id: number) {
    return this.orderService.cancelForAdmin(id);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.orderService.findOne(id, user.id);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.orderService.remove(id, user);
  }
}
