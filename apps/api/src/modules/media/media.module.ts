import { Module } from '@nestjs/common';
import { MediaService } from './media.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Media } from './entities/media.entity';
import { R2Module } from '../../common/storage/r2.module';

@Module({
  imports: [TypeOrmModule.forFeature([Media]), R2Module],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}
