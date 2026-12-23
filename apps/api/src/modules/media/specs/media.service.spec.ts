import { Test, TestingModule } from '@nestjs/testing';
import { MediaService } from '../media.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Media } from '../entities/media.entity';
import { R2Service } from 'src/common/storage/r2.service';
import type { BufferedUpload } from 'src/common/storage/interfaces/buffered-upload.interface';
import sharp from 'sharp';

jest.mock('sharp', () =>
  jest.fn((buffer: Buffer) => {
    let width = 0;
    const chain = {
      resize: jest.fn((value: number) => {
        width = value;
        return chain;
      }),
      webp: jest.fn(() => chain),
      toBuffer: jest.fn(async () =>
        Buffer.from(`${buffer.toString()}-${width}`),
      ),
    };
    return chain;
  }),
);

const file: BufferedUpload = {
  fieldname: 'poster',
  originalname: 'poster.png',
  encoding: '7bit',
  mimetype: 'image/png',
  size: 3,
  buffer: Buffer.from('raw'),
};

describe('MediaService', () => {
  let service: MediaService;
  const MEDIA_REPO_TOKEN = getRepositoryToken(Media);
  let mediaRepo: {
    save: jest.Mock;
    delete: jest.Mock;
    findOne: jest.Mock;
  };
  let r2Service: {
    uploadBuffer: jest.Mock;
    deleteFile: jest.Mock;
  };

  beforeEach(async () => {
    mediaRepo = {
      save: jest.fn(),
      delete: jest.fn(),
      findOne: jest.fn(),
    };
    r2Service = {
      uploadBuffer: jest.fn(),
      deleteFile: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MediaService,
        {
          provide: R2Service,
          useValue: r2Service,
        },
        {
          provide: MEDIA_REPO_TOKEN,
          useValue: mediaRepo,
        },
      ],
    }).compile();

    service = module.get<MediaService>(MediaService);
    (sharp as unknown as jest.Mock).mockClear();
  });

  it('media repo should be defined', () => {
    expect(mediaRepo).toBeDefined();
  });

  it('service should be defined', () => {
    expect(service).toBeDefined();
  });

  it('creates good and low quality webp variants before uploading both', async () => {
    r2Service.uploadBuffer
      .mockResolvedValueOnce({
        name: 'good-key',
        url: 'https://cdn.example/good',
        format: 'image/webp',
      })
      .mockResolvedValueOnce({
        name: 'low-key',
        url: 'https://cdn.example/low',
        format: 'image/webp',
      });
    mediaRepo.save.mockImplementation(async (value: Partial<Media>) => ({
      id: 'uuid',
      ...value,
    }));

    const result = await service.create(file);

    const chains = (sharp as unknown as jest.Mock).mock.results.map(
      (result) => result.value,
    );
    expect(sharp).toHaveBeenCalledTimes(2);
    expect(sharp).toHaveBeenNthCalledWith(1, file.buffer);
    expect(sharp).toHaveBeenNthCalledWith(2, file.buffer);
    expect(chains[0].resize).toHaveBeenCalledWith(1000);
    expect(chains[0].webp).toHaveBeenCalledWith({ quality: 80 });
    expect(chains[1].resize).toHaveBeenCalledWith(300);
    expect(chains[1].webp).toHaveBeenCalledWith({ quality: 40 });
    expect(r2Service.uploadBuffer).toHaveBeenNthCalledWith(
      1,
      Buffer.from('raw-1000'),
      'image/webp',
      'movies-posters',
    );
    expect(r2Service.uploadBuffer).toHaveBeenNthCalledWith(
      2,
      Buffer.from('raw-300'),
      'image/webp',
      'movies-posters/low',
    );
    expect(mediaRepo.save).toHaveBeenCalledWith({
      cloudId: 'good-key',
      url: 'https://cdn.example/good',
      format: 'image/png',
      lowCloudId: 'low-key',
      lowUrl: 'https://cdn.example/low',
    });
    expect(result).toEqual(
      expect.objectContaining({
        cloudId: 'good-key',
        lowCloudId: 'low-key',
        lowUrl: 'https://cdn.example/low',
      }),
    );
  });

  it('rejects empty files and non-image files', async () => {
    await expect(
      service.create({ ...file, buffer: Buffer.alloc(0) }),
    ).rejects.toThrow('movie poster should be provided');
    await expect(
      service.create({ ...file, mimetype: 'application/pdf' }),
    ).rejects.toThrow('movie poster must be an image');
    expect(r2Service.uploadBuffer).not.toHaveBeenCalled();
  });

  it('deletes the uploaded good variant when the low variant upload fails', async () => {
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    r2Service.uploadBuffer
      .mockResolvedValueOnce({
        name: 'good-key',
        url: 'https://cdn.example/good',
        format: 'image/webp',
      })
      .mockRejectedValueOnce(new Error('r2 down'));
    r2Service.deleteFile.mockResolvedValue(true);

    await expect(service.create(file)).rejects.toThrow('r2 down');
    expect(r2Service.deleteFile).toHaveBeenCalledWith('good-key');
    consoleSpy.mockRestore();
  });

  it('deletes both variants when deleting media', async () => {
    mediaRepo.findOne.mockResolvedValue({
      cloudId: 'good-key',
      lowCloudId: 'low-key',
    });
    r2Service.deleteFile.mockResolvedValue(true);
    mediaRepo.delete.mockResolvedValue({ affected: 1 });

    await expect(service.delete('good-key')).resolves.toBe(true);

    expect(mediaRepo.findOne).toHaveBeenCalledWith({
      where: { cloudId: 'good-key' },
    });
    expect(r2Service.deleteFile).toHaveBeenCalledWith('good-key');
    expect(r2Service.deleteFile).toHaveBeenCalledWith('low-key');
    expect(mediaRepo.delete).toHaveBeenCalledWith({ cloudId: 'good-key' });
  });
});
