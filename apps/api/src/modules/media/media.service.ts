import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Media } from './entities/media.entity';
import { Repository } from 'typeorm';
import { R2Service, R2UploadResult } from 'src/common/storage/r2.service';
import type { BufferedUpload } from 'src/common/storage/interfaces/buffered-upload.interface';
import sharp from 'sharp';

const IMAGE_VARIANTS = {
  good: { width: 1000, quality: 80, keyPrefix: 'movies-posters' },
  low: { width: 300, quality: 40, keyPrefix: 'movies-posters/low' },
} as const;

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(Media) private readonly mediaRepo: Repository<Media>,
    private readonly r2Service: R2Service,
  ) {}

  private async createVariant(
    buffer: Buffer,
    variant: (typeof IMAGE_VARIANTS)[keyof typeof IMAGE_VARIANTS],
  ) {
    return sharp(buffer)
      .resize(variant.width)
      .webp({ quality: variant.quality })
      .toBuffer();
  }

  async create(file: BufferedUpload) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('movie poster should be provided');
    }
    if (!file.mimetype?.startsWith('image/')) {
      throw new BadRequestException('movie poster must be an image');
    }

    let goodUpload: R2UploadResult | undefined;
    let lowUpload: R2UploadResult | undefined;

    try {
      const [goodBuffer, lowBuffer] = await Promise.all([
        this.createVariant(file.buffer, IMAGE_VARIANTS.good),
        this.createVariant(file.buffer, IMAGE_VARIANTS.low),
      ]);

      goodUpload = await this.r2Service.uploadBuffer(
        goodBuffer,
        'image/webp',
        IMAGE_VARIANTS.good.keyPrefix,
      );
      lowUpload = await this.r2Service.uploadBuffer(
        lowBuffer,
        'image/webp',
        IMAGE_VARIANTS.low.keyPrefix,
      );

      return await this.mediaRepo.save({
        cloudId: goodUpload.name,
        url: goodUpload.url,
        format: file.mimetype,
        lowCloudId: lowUpload.name,
        lowUrl: lowUpload.url,
      });
    } catch (error) {
      await Promise.all(
        [goodUpload, lowUpload]
          .filter((upload): upload is R2UploadResult => Boolean(upload))
          .map((upload) => this.r2Service.deleteFile(upload.name)),
      );
      console.log(error);
      throw new BadRequestException(error.message);
    }
  }

  async delete(fileName: string) {
    const media = await this.mediaRepo.findOne({
      where: { cloudId: fileName },
    });

    await Promise.all([
      this.r2Service.deleteFile(fileName),
      media?.lowCloudId
        ? this.r2Service.deleteFile(media.lowCloudId)
        : Promise.resolve(false),
    ]);
    await this.mediaRepo.delete({ cloudId: fileName });
    return true;
  }
}
