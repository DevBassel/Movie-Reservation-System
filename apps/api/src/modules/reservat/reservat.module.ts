import { Module } from '@nestjs/common';
import { ReservatService } from './reservat.service';
import { ReservatController } from './reservat.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reservat } from './entities/reservat.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Reservat])],
  controllers: [ReservatController],
  providers: [ReservatService],
  exports: [ReservatService],
})
export class ReservatModule {}
