import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ReservatService } from '../reservat.service';
import { Reservat } from '../entities/reservat.entity';
import { Movie } from '../../movies/entities/movie.entity';
import type { JwtPayload } from '../../auth/dto/jwt-payload.dto';

const USER: JwtPayload = {
  id: '6d2fa068-08f4-4c05-9880-6813381e3869',
  name: 'bassel',
  email: 'bassel@gmail.com',
  role: 'user',
};

const MOVIE_ID = '62b1b5cf-e549-4765-a57e-2ab05bbdecf0';

const RESERVAT = {
  id: '876a6962-f4ca-4c68-873f-11c33f98b4b5',
  movieId: MOVIE_ID,
  userId: USER.id,
  seats: 2,
  createdAt: new Date(),
} as Reservat;

describe('ReservatService', () => {
  let service: ReservatService;
  let reservatRepo: any;
  let movieRepo: any;
  let manager: any;

  beforeEach(async () => {
    reservatRepo = {
      createQueryBuilder: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
    };
    movieRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
    };
    manager = {
      getRepository: jest.fn((entity) =>
        entity === Movie ? movieRepo : reservatRepo,
      ),
    };
    reservatRepo.manager = {
      transaction: jest.fn(async (cb) => cb(manager)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReservatService,
        { provide: getRepositoryToken(Reservat), useValue: reservatRepo },
      ],
    }).compile();

    service = module.get<ReservatService>(ReservatService);
  });

  it('service should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('locks movie row, increments reservs by seats, and creates reservation', async () => {
      movieRepo.findOne.mockResolvedValue({
        id: MOVIE_ID,
        seats: 10,
        reservs: 3,
      });
      movieRepo.save.mockImplementation(async (movie) => movie);
      reservatRepo.create.mockImplementation((data) => data);
      reservatRepo.save.mockResolvedValue(RESERVAT);

      const result = await service.create(
        { movieId: MOVIE_ID, seats: 2 },
        USER.id,
      );

      expect(movieRepo.findOne).toHaveBeenCalledWith({
        where: { id: MOVIE_ID },
        lock: { mode: 'pessimistic_write' },
      });
      expect(movieRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ reservs: 5 }),
      );
      expect(reservatRepo.save).toHaveBeenCalled();
      expect(result).toBe(RESERVAT);
    });

    it('rejects when not enough seats remain', async () => {
      movieRepo.findOne.mockResolvedValue({
        id: MOVIE_ID,
        seats: 10,
        reservs: 9,
      });

      await expect(
        service.create({ movieId: MOVIE_ID, seats: 2 }, USER.id),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(movieRepo.save).not.toHaveBeenCalled();
      expect(reservatRepo.save).not.toHaveBeenCalled();
    });

    it('rejects when movie is missing', async () => {
      movieRepo.findOne.mockResolvedValue(null);

      await expect(
        service.create({ movieId: MOVIE_ID, seats: 2 }, USER.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('remove', () => {
    it('locks movie row, decrements reservs by reservation seats, and deletes reservation', async () => {
      reservatRepo.findOne.mockResolvedValue(RESERVAT);
      movieRepo.findOne.mockResolvedValue({
        id: MOVIE_ID,
        seats: 10,
        reservs: 5,
      });
      movieRepo.save.mockImplementation(async (movie) => movie);
      reservatRepo.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove(RESERVAT.id, USER.id);

      expect(reservatRepo.findOne).toHaveBeenCalledWith({
        where: { id: RESERVAT.id, userId: USER.id },
        lock: { mode: 'pessimistic_write' },
      });
      expect(movieRepo.findOne).toHaveBeenCalledWith({
        where: { id: MOVIE_ID },
        lock: { mode: 'pessimistic_write' },
      });
      expect(movieRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ reservs: 3 }),
      );
      expect(reservatRepo.delete).toHaveBeenCalledWith({
        userId: USER.id,
        id: RESERVAT.id,
      });
      expect(result).toEqual({ affected: 1 });
    });

    it('rejects when reservation is missing', async () => {
      reservatRepo.findOne.mockResolvedValue(null);

      await expect(service.remove(RESERVAT.id, USER.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(movieRepo.save).not.toHaveBeenCalled();
      expect(reservatRepo.delete).not.toHaveBeenCalled();
    });
  });
});
