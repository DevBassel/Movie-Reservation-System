import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { IENV, IR2 } from '../../config/env.interface';
import { R2Service } from '../r2.service';
import type { BufferedUpload } from '../interfaces/buffered-upload.interface';

const mockSend = jest.fn();

jest.mock('@aws-sdk/client-s3', () => {
  const actual = jest.requireActual('@aws-sdk/client-s3') as Record<
    string,
    unknown
  >;
  return {
    ...actual,
    S3Client: jest.fn().mockImplementation(() => ({
      send: mockSend,
      destroy: jest.fn(),
    })),
  };
});

jest.mock('sharp', () =>
  jest.fn(() => ({
    resize: jest.fn().mockReturnThis(),
    webp: jest.fn().mockReturnThis(),
    toBuffer: jest.fn().mockResolvedValue(Buffer.from('optimized-image')),
  })),
);

const r2Config: IR2 = {
  accountId: 'test-account-id',
  accessKeyId: 'test-access-key-id',
  secretAccessKey: 'test-secret-access-key',
  bucket: 'movie-reservation',
  publicUrl: 'https://pub-test.r2.dev/',
};

const buildService = (): R2Service => {
  const config = {
    getOrThrow: (key: string) => (key === 'r2' ? r2Config : undefined),
  } as unknown as ConfigService<IENV>;

  return new R2Service(config);
};

const file = (mimetype: string, buffer: Buffer): BufferedUpload => ({
  fieldname: 'poster',
  originalname: 'poster',
  encoding: '7bit',
  mimetype,
  size: buffer.length,
  buffer,
});

describe('R2Service', () => {
  beforeEach(() => {
    mockSend.mockReset();
    (sharp as unknown as jest.Mock).mockClear();
    (S3Client as unknown as jest.Mock).mockClear();
  });

  it('configures S3Client with the R2 endpoint and credentials', () => {
    buildService();

    const options = (S3Client as unknown as jest.Mock).mock.calls[0][0];
    expect(options).toEqual({
      region: 'auto',
      endpoint: 'https://test-account-id.r2.cloudflarestorage.com',
      credentials: {
        accessKeyId: 'test-access-key-id',
        secretAccessKey: 'test-secret-access-key',
      },
    });
  });

  it('uploads non-image files as-is and returns name, url and format', async () => {
    const service = buildService();
    mockSend.mockResolvedValue({});

    const result = await service.uploadFile(
      file('application/pdf', Buffer.from('pdf-data')),
    );

    const command = mockSend.mock.calls[0][0] as PutObjectCommand;
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toEqual(
      expect.objectContaining({
        Bucket: 'movie-reservation',
        Body: Buffer.from('pdf-data'),
        ContentType: 'application/pdf',
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
    expect(command.input.Key).toMatch(/^movies-posters\//);
    expect(sharp).not.toHaveBeenCalled();
    expect(result).toEqual({
      name: command.input.Key,
      url: `https://pub-test.r2.dev/${command.input.Key}`,
      format: 'application/pdf',
    });
  });

  it('optimizes images to webp before upload', async () => {
    const service = buildService();
    mockSend.mockResolvedValue({});

    const result = await service.uploadFile(
      file('image/png', Buffer.from('image-data')),
    );

    const command = mockSend.mock.calls[0][0] as PutObjectCommand;
    expect(sharp).toHaveBeenCalledWith(Buffer.from('image-data'));
    expect(command.input.Body).toEqual(Buffer.from('optimized-image'));
    expect(command.input.ContentType).toBe('image/webp');
    expect(result.format).toBe('image/png');
  });

  it('rejects empty files', async () => {
    const service = buildService();

    await expect(
      service.uploadFile(file('image/png', Buffer.alloc(0))),
    ).rejects.toThrow('uploaded file cannot be empty');
    expect(mockSend).not.toHaveBeenCalled();
  });

  it('deletes files from R2', async () => {
    const service = buildService();
    mockSend.mockResolvedValue({});

    await expect(service.deleteFile('movies-posters/poster')).resolves.toBe(
      true,
    );

    const command = mockSend.mock.calls[0][0] as DeleteObjectCommand;
    expect(command).toBeInstanceOf(DeleteObjectCommand);
    expect(command.input).toEqual({
      Bucket: 'movie-reservation',
      Key: 'movies-posters/poster',
    });
  });

  it('returns false when deleting a file fails', async () => {
    const service = buildService();
    mockSend.mockRejectedValue(new Error('r2 error'));

    await expect(service.deleteFile('movies-posters/poster')).resolves.toBe(
      false,
    );
  });
});
