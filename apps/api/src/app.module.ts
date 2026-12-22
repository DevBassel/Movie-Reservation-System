import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { validateEnv } from './common/config/env.validation';
import { ConfigEnv } from './common/config/config';
import { IENV, IJWT } from './common/config/env.interface';
import type { Duration } from '@nestjs/authentication';
import { DbModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { MoviesModule } from './modules/movies/movies.module';
import { CategoryModule } from './modules/category/category.module';
import { MediaModule } from './modules/media/media.module';
import { R2Module } from './common/storage/r2.module';
import { ReservatModule } from './modules/reservat/reservat.module';
import { PaymentModule } from './modules/payment/payment.module';
import { OrderModule } from './modules/order/order.module';
import { EmailsModule } from './modules/emails/emails.module';
import { SchedulingModule } from './modules/scheduling/scheduling.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      load: [ConfigEnv],
    }),
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<IENV>) => {
        const { secret, expiresIn } = config.getOrThrow<IJWT>('jwt');
        return {
          accessToken: {
            key: secret,
            ttl: expiresIn as Duration,
            allowShortSecret: true,
          },
          refreshToken: false,
        };
      },
    }),
    DbModule,
    AuthModule,
    UsersModule,
    MoviesModule,
    CategoryModule,
    MediaModule,
    R2Module,
    ReservatModule,
    PaymentModule,
    OrderModule,
    EmailsModule,
    SchedulingModule,
  ],
})
export class AppModule {}
