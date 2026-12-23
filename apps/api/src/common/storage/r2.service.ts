import { randomUUID } from 'crypto';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { IENV, IR2 } from '../config/env.interface';
import type { BufferedUpload } from './interfaces/buffered-upload.interface';

export interface R2UploadResult {
  name: string;
  url: string;
  format: string;
}

@Injectable()
export class R2Service {
  private readonly logger = new Logger(R2Service.name);
  private readonly client: S3Client;
  private readonly config: IR2;

  constructor(config: ConfigService<IENV>) {
    this.config = config.getOrThrow<IR2>('r2');
    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${this.config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: this.config.accessKeyId,
        secretAccessKey: this.config.secretAccessKey,
      },
    });
  }

  async uploadBuffer(
    buffer: Buffer,
    contentType: string,
    keyPrefix = 'movies-posters',
  ): Promise<R2UploadResult> {
    if (!buffer?.length) {
      throw new BadRequestException('uploaded file cannot be empty');
    }

    const fileName = `${keyPrefix}/${randomUUID()}__${new Date().toISOString()}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: fileName,
        Body: buffer,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );

    return {
      name: fileName,
      url: this.getPublicUrl(fileName),
      format: contentType,
    };
  }

  getPublicUrl(filePath: string): string {
    if (!filePath) return filePath;
    if (/^https?:\/\//i.test(filePath)) return filePath;

    const baseUrl = this.config.publicUrl.replace(/\/+$/, '');
    return `${baseUrl}/${filePath.replace(/^\/+/, '')}`;
  }

  async uploadFile(file: BufferedUpload): Promise<R2UploadResult> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('uploaded file cannot be empty');
    }

    return this.uploadBuffer(file.buffer, file.mimetype);
  }

  async deleteFile(fileName: string): Promise<boolean> {
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.config.bucket,
          Key: fileName,
        }),
      );
      this.logger.log(`Deleted R2 object ${fileName}`);
      return true;
    } catch (error) {
      this.logger.error(
        `Failed to delete R2 object ${fileName}`,
        error instanceof Error ? error.stack : String(error),
      );
      return false;
    }
  }
}
