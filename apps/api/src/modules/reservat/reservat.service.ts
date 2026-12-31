import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateReservatDto } from './dto/create-reservat.dto';
import { Reservat } from './entities/reservat.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { type EntityManager, Repository } from 'typeorm';
import { Movie } from '../movies/entities/movie.entity';
import type { JwtPayload } from '../auth/dto/jwt-payload.dto';
import { MediaService } from '../media/media.service';
import { pagination } from 'src/common/pagination/pagination';
import {
  findInvalidSeatLabels,
  resolveMovieLayout,
} from '../movies/utils/seat-layout';

@Injectable()
export class ReservatService {
  constructor(
    @InjectRepository(Reservat)
    private readonly reservatRepo: Repository<Reservat>,
    private readonly mediaService: MediaService,
  ) {}

  create({ movieId, seatLabels }: CreateReservatDto, userId: number) {
    return this.reservatRepo.manager.transaction(async (manager) => {
      const movieRepo = manager.getRepository(Movie);
      const reservatRepo = manager.getRepository(Reservat);

      // Serialize seat allocation with order creation and other reservations.
      const movie = await movieRepo.findOne({
        where: { id: movieId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!movie) throw new NotFoundException('movie not found');

      if (!Array.isArray(seatLabels) || seatLabels.length === 0)
        throw new BadRequestException('seat labels are required');

      if (new Set(seatLabels).size !== seatLabels.length)
        throw new BadRequestException('duplicate seat labels');

      const layout = resolveMovieLayout(movie);
      const invalidLabels = findInvalidSeatLabels(seatLabels, layout);
      if (invalidLabels.length)
        throw new BadRequestException(
          `invalid seats for this movie: ${invalidLabels.join(', ')}`,
        );

      const existingReservats = await reservatRepo.find({
        where: { movieId },
        select: ['id', 'seatLabels'],
      });
      const reservedLabels = new Set(
        existingReservats.flatMap((reservat) => reservat.seatLabels ?? []),
      );
      const takenLabels = seatLabels.filter((label) =>
        reservedLabels.has(label),
      );
      if (takenLabels.length)
        throw new ConflictException(
          `seats already reserved: ${takenLabels.join(', ')}`,
        );

      const seats = seatLabels.length;
      const availableSeats = movie.seats - movie.reservs;
      if (availableSeats < seats)
        throw new BadRequestException(
          `not enough seats, only ${Math.max(availableSeats, 0)} available`,
        );

      movie.reservs += seats;
      await movieRepo.save(movie);

      return reservatRepo.save(
        reservatRepo.create({
          movieId,
          userId,
          seats,
          seatLabels,
        }),
      );
    });
  }

  async findAll(user: JwtPayload, page: number = 1, limit: number = 10) {
    const Q = this.reservatRepo
      .createQueryBuilder('reservat')
      .leftJoinAndSelect('reservat.movie', 'movie')
      .leftJoinAndSelect('movie.poster', 'poster')
      .where('reservat.userId = :id', { id: user.id })
      .orderBy('reservat.createdAt', 'DESC')
      // don't kill performans with select *
      .select([
        'reservat.id',
        'reservat.createdAt',
        'reservat.seats',
        'reservat.seatLabels',
        'movie.id',
        'movie.title',
        'movie.slug',
        'movie.showtime',
        'poster.url',
        'poster.lowUrl',
      ]);

    const result = await pagination(Q, page, limit);
    return {
      ...result,
      data: result.data.map((reservat) =>
        this.mediaService.withPublicMoviePoster(reservat),
      ),
    };
  }

  findAllForAdmin(page: number, limit: number) {
    const query = this.reservatRepo
      .createQueryBuilder('reservat')
      .leftJoin('reservat.user', 'customer')
      .leftJoin('reservat.movie', 'movie')
      .select([
        'reservat.id',
        'reservat.createdAt',
        'reservat.userId',
        'reservat.movieId',
        'reservat.seats',
        'reservat.seatLabels',
        'customer.id',
        'customer.name',
        'customer.email',
        'movie.id',
        'movie.title',
        'movie.showtime',
      ])
      .orderBy({ 'reservat.createdAt': 'DESC', 'reservat.id': 'DESC' });

    return pagination(query, page, limit);
  }

  async findAllOfUssers(showtime: Date, currentDate: Date) {
    const Q = this.reservatRepo
      .createQueryBuilder('reservat')
      .leftJoinAndSelect('reservat.movie', 'movie')
      .leftJoinAndSelect('reservat.user', 'user')
      .leftJoinAndSelect('movie.poster', 'poster')
      .where('movie.showtime BETWEEN :currentDate AND :showtime', {
        currentDate,
        showtime,
      })
      .select([
        'reservat.id',
        'reservat.seats',
        'reservat.seatLabels',
        'reservat.createdAt',
        'user.id',
        'user.name',
        'user.email',
        'movie.id',
        'movie.title',
        'movie.slug',
        'movie.showtime',
        'poster.url',
        'poster.lowUrl',
      ]);

    const reservats = await Q.getMany();
    return reservats.map((reservat) =>
      this.mediaService.withPublicMoviePoster(reservat),
    );
  }

  async findOne(id: number, user: JwtPayload) {
    const reservat = await this.reservatRepo
      .createQueryBuilder('reservat')
      .where('reservat.id = :id AND reservat.userId = :userId', {
        id,
        userId: user.id,
      })
      .leftJoinAndSelect('reservat.movie', 'movie')
      .leftJoinAndSelect('movie.poster', 'poster')
      // don't kill performans with select *
      .select([
        'reservat.id',
        'reservat.createdAt',
        'reservat.seats',
        'reservat.seatLabels',
        'movie.id',
        'movie.title',
        'movie.slug',
        'movie.discription',
        'movie.showtime',
        'movie.seats',
        'movie.reservs',
        'poster.id',
        'poster.url',
        'poster.lowUrl',
      ])
      .getOne();

    if (!reservat) throw new NotFoundException('reservat not found');

    return this.mediaService.withPublicMoviePoster(reservat);
  }

  remove(id: number, userId: number) {
    return this.reservatRepo.manager.transaction((manager) =>
      this.removeInTransaction(manager, id, userId),
    );
  }

  async removeInTransaction(
    manager: EntityManager,
    id: number,
    userId: number,
  ) {
    const reservatRepo = manager.getRepository(Reservat);
    const movieRepo = manager.getRepository(Movie);

    const reservat = await reservatRepo.findOne({
      where: { id, userId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!reservat) throw new NotFoundException('reservat not found');

    const movie = await movieRepo.findOne({
      where: { id: reservat.movieId },
      lock: { mode: 'pessimistic_write' },
    });

    if (movie) {
      movie.reservs = Math.max(0, movie.reservs - reservat.seats);
      await movieRepo.save(movie);
    }

    return reservatRepo.delete({ userId, id });
  }
}
