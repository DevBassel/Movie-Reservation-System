import { Module } from '@nestjs/common';
import { ReservatService } from './reservat.service';
import { ReservatController } from './reservat.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reservat } from './entities/reservat.entity';
import { MediaModule } from '../media/media.module';

@Module({
  imports: [TypeOrmModule.forFeature([Reservat]), MediaModule],
  controllers: [ReservatController],
  providers: [ReservatService],
  exports: [ReservatService],
})
export class ReservatModule {}
