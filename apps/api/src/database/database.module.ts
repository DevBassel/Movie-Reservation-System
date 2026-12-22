import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IENV, IDB } from 'src/common/config/env.interface';
import { buildDataSourceOptions } from './data-source-options';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<IENV>) => {
        const db = config.getOrThrow<IDB>('db');
        return {
          ...buildDataSourceOptions(db),
          autoLoadEntities: true,

          logging: true,
        };
      },
    }),
  ],
})
export class DbModule {}
