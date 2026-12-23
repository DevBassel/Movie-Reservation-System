import { Logger, Module, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { IENV } from '../../common/config/env.interface';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule implements OnModuleInit {
  private readonly logger = new Logger(UsersModule.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly config: ConfigService<IENV>,
  ) {}

  async onModuleInit() {
    const admin = this.config.get('admin');
    if (!admin?.name || !admin?.email || !admin?.password) return;

    await this.usersService.seedAdmin(admin);
    this.logger.log(`Admin seed checked for ${admin.email}`);
  }
}
