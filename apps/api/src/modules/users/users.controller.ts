import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { RoleGuard } from '../auth/guards/role.guard';
import { SetRoles } from 'src/modules/auth/decorators/role.decorator';
import { RoleType } from '../auth/enums/roleType.enum';
import type { JwtPayload } from 'src/modules/auth/dto/jwt-payload.dto';
import { SetAdminType } from './types/set-admin.type';

@Controller('users')
@UseGuards(RoleGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @SetRoles(RoleType.ADMIN)
  findAll() {
    return this.usersService.findAll();
  }

  @Get('profile')
  getProfile(@CurrentUser() user: JwtPayload) {
    return this.usersService.findOne({ id: user.id });
  }

  @Get('profile/:id')
  @SetRoles(RoleType.ADMIN)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne({ id });
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(id, updateUserDto);
  }

  @Patch(':id/admin')
  @SetRoles(RoleType.ADMIN)
  setAdmin(
    @Param('id', ParseIntPipe) userId: number,
    @Query('type') type: SetAdminType,
  ) {
    return this.usersService.setAdmin(userId, type);
  }

  @Delete(':id')
  @SetRoles(RoleType.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.remove(id);
  }
}
