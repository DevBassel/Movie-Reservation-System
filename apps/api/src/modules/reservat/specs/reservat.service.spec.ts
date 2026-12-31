import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ReservatService } from '../reservat.service';
import { Reservat } from '../entities/reservat.entity';
import { Movie } from '../../movies/entities/movie.entity';
import type { JwtPayload } from '../../auth/dto/jwt-payload.dto';
import { MediaService } from '../../media/media.service';

const USER: JwtPayload = {
  id: 1,
  name: 'bassel',
  email: 'bassel@gmail.com',
  role: 'user',
};

const MOVIE_ID = 2;

const RESERVAT = {
  id: 3,
  movieId: MOVIE_ID,
  userId: USER.id,
  seats: 2,
  seatLabels: ['A1', 'A2'],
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
      find: jest.fn(),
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
        {
          provide: MediaService,
          useValue: {
            withPublicMoviePoster: jest.fn((entity) => entity),
          },
        },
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
        rows: 1,
        seatsPerRow: 10,
        seats: 10,
        reservs: 3,
      });
      reservatRepo.find.mockResolvedValue([]);
      movieRepo.save.mockImplementation(async (movie) => movie);
      reservatRepo.create.mockImplementation((data) => data);
      reservatRepo.save.mockResolvedValue(RESERVAT);

      const result = await service.create(
        { movieId: MOVIE_ID, seatLabels: ['A1', 'A2'] },
        USER.id,
      );

      expect(movieRepo.findOne).toHaveBeenCalledWith({
        where: { id: MOVIE_ID },
        lock: { mode: 'pessimistic_write' },
      });
      expect(movieRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ reservs: 5 }),
      );
      expect(reservatRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          seats: 2,
          seatLabels: ['A1', 'A2'],
        }),
      );
      expect(result).toBe(RESERVAT);
    });

    it('rejects seats that are already reserved', async () => {
      movieRepo.findOne.mockResolvedValue({
        id: MOVIE_ID,
        rows: 1,
        seatsPerRow: 10,
        seats: 10,
        reservs: 3,
      });
      reservatRepo.find.mockResolvedValue([{ id: 1, seatLabels: ['A2'] }]);

      await expect(
        service.create(
          { movieId: MOVIE_ID, seatLabels: ['A1', 'A2'] },
          USER.id,
        ),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(movieRepo.save).not.toHaveBeenCalled();
      expect(reservatRepo.save).not.toHaveBeenCalled();
    });

    it('rejects seats outside the movie layout', async () => {
      movieRepo.findOne.mockResolvedValue({
        id: MOVIE_ID,
        rows: 1,
        seatsPerRow: 10,
        seats: 10,
        reservs: 3,
      });

      await expect(
        service.create({ movieId: MOVIE_ID, seatLabels: ['B1'] }, USER.id),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(reservatRepo.save).not.toHaveBeenCalled();
    });

    it('rejects when not enough seats remain', async () => {
      movieRepo.findOne.mockResolvedValue({
        id: MOVIE_ID,
        rows: 1,
        seatsPerRow: 10,
        seats: 10,
        reservs: 9,
      });
      reservatRepo.find.mockResolvedValue([]);

      await expect(
        service.create(
          { movieId: MOVIE_ID, seatLabels: ['A1', 'A2'] },
          USER.id,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(movieRepo.save).not.toHaveBeenCalled();
      expect(reservatRepo.save).not.toHaveBeenCalled();
    });

    it('rejects when movie is missing', async () => {
      movieRepo.findOne.mockResolvedValue(null);

      await expect(
        service.create(
          { movieId: MOVIE_ID, seatLabels: ['A1', 'A2'] },
          USER.id,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('returns paginated reservations with public posters', async () => {
      const qb = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[RESERVAT], 12]),
      };
      reservatRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.findAll(USER, 2, 10);

      expect(qb.where).toHaveBeenCalledWith('reservat.userId = :id', {
        id: USER.id,
      });
      expect(qb.skip).toHaveBeenCalledWith(10);
      expect(qb.take).toHaveBeenCalledWith(10);
      expect(result).toEqual({
        data: [RESERVAT],
        total: 12,
        pages: 2,
        page: 2,
        limit: 10,
      });
    });
  });

  it('paginates all customers’ reservations in stable newest-first order', async () => {
    const qb = {
      leftJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[RESERVAT], 21]),
    };
    reservatRepo.createQueryBuilder.mockReturnValue(qb);

    const result = await service.findAllForAdmin(2, 30);

    expect(qb.skip).toHaveBeenCalledWith(20);
    expect(qb.take).toHaveBeenCalledWith(20);
    expect(qb.orderBy).toHaveBeenCalledWith({
      'reservat.createdAt': 'DESC',
      'reservat.id': 'DESC',
    });
    expect(qb.select.mock.calls[0][0]).toEqual(
      expect.arrayContaining([
        'customer.email',
        'movie.showtime',
        'reservat.seatLabels',
      ]),
    );
    expect(qb.select.mock.calls[0][0]).not.toContain('customer.password');
    expect(result).toEqual({
      data: [RESERVAT],
      total: 21,
      pages: 2,
      page: 2,
      limit: 20,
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
