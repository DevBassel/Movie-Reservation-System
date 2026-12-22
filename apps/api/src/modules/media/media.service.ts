import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Media } from './entities/media.entity';
import { Repository } from 'typeorm';
import { R2Service } from 'src/common/storage/r2.service';
import type { BufferedUpload } from 'src/common/storage/interfaces/buffered-upload.interface';

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(Media) private readonly mediaRepo: Repository<Media>,
    private readonly r2Service: R2Service,
  ) {}
  async create(file: BufferedUpload) {
    try {
      if (!file)
        throw new BadRequestException('movie poster shoulde be provide');
      const upload = await this.r2Service.uploadFile(file);

      return this.mediaRepo.save({
        cloudId: upload.name,
        url: upload.url,
        format: upload.format,
      });
    } catch (error) {
      console.log(error);
      throw new BadRequestException(error.message);
    }
  }

  async delete(fileName: string) {
    await this.r2Service.deleteFile(fileName);
    await this.mediaRepo.delete({ cloudId: fileName });
    return true;
  }
}
