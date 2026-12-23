import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateReservatDto } from './dto/create-reservat.dto';
import { Reservat } from './entities/reservat.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Movie } from '../movies/entities/movie.entity';
import type { JwtPayload } from '../auth/dto/jwt-payload.dto';

@Injectable()
export class ReservatService {
  constructor(
    @InjectRepository(Reservat)
    private readonly reservatRepo: Repository<Reservat>,
  ) {}

  create({ movieId, seats }: CreateReservatDto, userId: number) {
    return this.reservatRepo.manager.transaction(async (manager) => {
      const movieRepo = manager.getRepository(Movie);
      const reservatRepo = manager.getRepository(Reservat);

      // Serialize seat allocation with order creation and other reservations.
      const movie = await movieRepo.findOne({
        where: { id: movieId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!movie) throw new NotFoundException('movie not found');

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
        }),
      );
    });
  }

  findAll(user: JwtPayload) {
    const Q = this.reservatRepo
      .createQueryBuilder('reservat')
      .leftJoinAndSelect('reservat.movie', 'movie')
      .leftJoinAndSelect('movie.poster', 'poster')
      .where('reservat.userId = :id', { id: user.id })
      // don't kill performans with select *
      .select([
        'reservat.id',
        'reservat.createdAt',
        'reservat.seats',
        'movie.id',
        'movie.title',
        'movie.slug',
        'movie.showtime',
        'poster.url',
        'poster.lowUrl',
      ]);

    return Q.getMany();
  }

  findAllOfUssers(showtime: Date, currentDate: Date) {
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

    return Q.getMany();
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

    return reservat;
  }

  remove(id: number, userId: number) {
    return this.reservatRepo.manager.transaction(async (manager) => {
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
    });
  }
}
