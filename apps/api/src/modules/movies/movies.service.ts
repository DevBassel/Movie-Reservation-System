import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateMovieDto } from './dto/create-movie.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Movie } from './entities/movie.entity';
import { MoreThan, Repository } from 'typeorm';
import { MediaService } from '../media/media.service';
import { CategoryService } from '../category/category.service';
import { pagination } from 'src/common/pagination/pagination';
import { MoviesFilter } from './interfaces/movies-filters.interface';
import { isDateString } from 'class-validator';
import { slugify } from 'src/common/utils/slugify';
import type { BufferedUpload } from 'src/common/storage/interfaces/buffered-upload.interface';
import { Order } from '../order/entities/order.entity';
import { OrderStatus } from '../order/enums/order-status.enum';
import { Reservat } from '../reservat/entities/reservat.entity';
import {
  DEFAULT_SEATS_PER_ROW,
  isSeatLabelInLayout,
  MovieLayout,
  resolveMovieLayout,
  rowLetter,
  seatLabel,
} from './utils/seat-layout';

@Injectable()
export class MoviesService {
  constructor(
    @InjectRepository(Movie) private readonly movieRepo: Repository<Movie>,
    private readonly mediaService: MediaService,
    private readonly categoryService: CategoryService,
  ) {}

  private buildSlug(title: string) {
    const slug = slugify(title);
    if (!slug) {
      throw new BadRequestException('movie title must produce a valid slug');
    }
    return slug;
  }

  private resolveCreateLayout(dto: CreateMovieDto): MovieLayout & {
    seats: number;
  } {
    const hasRows = dto.rows !== undefined && dto.rows !== null;
    const hasSeatsPerRow =
      dto.seatsPerRow !== undefined && dto.seatsPerRow !== null;

    if (hasRows !== hasSeatsPerRow)
      throw new BadRequestException(
        'rows and seatsPerRow must be provided together',
      );

    if (hasRows && hasSeatsPerRow) {
      if (dto.rows < 1 || dto.seatsPerRow < 1)
        throw new BadRequestException('rows and seatsPerRow must be positive');
      return {
        rows: dto.rows,
        seatsPerRow: dto.seatsPerRow,
        seats: dto.rows * dto.seatsPerRow,
      };
    }

    if (dto.seats !== undefined && dto.seats !== null) {
      if (dto.seats < 1)
        throw new BadRequestException('seats must be positive');
      const rows = Math.ceil(dto.seats / DEFAULT_SEATS_PER_ROW);
      return {
        rows,
        seatsPerRow: DEFAULT_SEATS_PER_ROW,
        seats: rows * DEFAULT_SEATS_PER_ROW,
      };
    }

    throw new BadRequestException('seats or rows and seatsPerRow are required');
  }

  private resolveUpdateLayout(
    movie: Movie,
    dto: UpdateMovieDto,
  ): (MovieLayout & { seats: number }) | null {
    const hasRows = dto.rows !== undefined && dto.rows !== null;
    const hasSeatsPerRow =
      dto.seatsPerRow !== undefined && dto.seatsPerRow !== null;

    if (hasRows || hasSeatsPerRow) {
      const current = resolveMovieLayout(movie);
      const rows = hasRows ? dto.rows : current.rows;
      const seatsPerRow = hasSeatsPerRow
        ? dto.seatsPerRow
        : current.seatsPerRow;
      if (rows < 1 || seatsPerRow < 1)
        throw new BadRequestException('rows and seatsPerRow must be positive');
      return { rows, seatsPerRow, seats: rows * seatsPerRow };
    }

    if (dto.seats !== undefined && dto.seats !== null) {
      if (dto.seats < 1)
        throw new BadRequestException('seats must be positive');
      const rows = Math.ceil(dto.seats / DEFAULT_SEATS_PER_ROW);
      return {
        rows,
        seatsPerRow: DEFAULT_SEATS_PER_ROW,
        seats: rows * DEFAULT_SEATS_PER_ROW,
      };
    }

    return null;
  }

  private async assertLayoutChangeAllowed(movie: Movie, layout: MovieLayout) {
    const orderRepo = this.movieRepo.manager.getRepository(Order);
    const reservatRepo = this.movieRepo.manager.getRepository(Reservat);

    const [pendingOrders, reservats] = await Promise.all([
      orderRepo.find({
        where: {
          movieId: movie.id,
          status: OrderStatus.PENDING,
          expiresAt: MoreThan(new Date()),
        },
        select: ['id', 'seatLabels'],
      }),
      reservatRepo.find({
        where: { movieId: movie.id },
        select: ['id', 'seatLabels'],
      }),
    ]);

    const activeLabels = [
      ...pendingOrders.flatMap((order) => order.seatLabels ?? []),
      ...reservats.flatMap((reservat) => reservat.seatLabels ?? []),
    ];
    const invalidLabels = [
      ...new Set(
        activeLabels.filter((label) => !isSeatLabelInLayout(label, layout)),
      ),
    ];
    if (invalidLabels.length)
      throw new ConflictException(
        `cannot change seat layout: booked seats outside new layout (${invalidLabels.join(', ')})`,
      );

    const pendingSeats = pendingOrders.reduce(
      (total, order) => total + (order.seatLabels?.length ?? 0),
      0,
    );
    if (movie.reservs + pendingSeats > layout.rows * layout.seatsPerRow)
      throw new ConflictException(
        'cannot change seat layout: capacity is smaller than active bookings',
      );
  }

  async create(createMovieDto: CreateMovieDto, poster: BufferedUpload) {
    const checkCategory = await this.categoryService.findOne(
      createMovieDto.categoryId,
    );

    if (!checkCategory) throw new NotFoundException('category not found');

    const slug = this.buildSlug(createMovieDto.title);
    const layout = this.resolveCreateLayout(createMovieDto);
    const media = await this.mediaService.create(poster);

    try {
      const movie = await this.movieRepo.save({
        ...createMovieDto,
        ...layout,
        slug,
        poster: media,
      });
      return this.mediaService.withPublicPoster(movie);
    } catch (error) {
      await this.mediaService.delete(media.cloudId);
      if (error?.code === '23505') {
        throw new ConflictException('movie slug already exists');
      }
      throw error;
    }
  }

  async findAll(page: number, limit: number, filter: MoviesFilter) {
    const Q = this.movieRepo
      .createQueryBuilder('movie')
      .leftJoinAndSelect('movie.category', 'category')
      .leftJoinAndSelect('movie.poster', 'poster')
      .select([
        'movie.id',
        'movie.title',
        'movie.slug',
        'movie.discription',
        'movie.poster',
        'movie.showtime',
        'movie.rows',
        'movie.seatsPerRow',
        'movie.seats',
        'movie.price',
        'movie.reservs',
        'movie.createdAt',
        'category.id',
        'category.name',
        'poster.id',
        'poster.url',
        'poster.lowUrl',
      ]);

    filter.category &&
      Q.andWhere('LOWER(category.name) = LOWER(:categoryName)', {
        categoryName: filter.category,
      });

    const hasShowTime = Boolean(filter.showTime);
    const hasBetweenTime = Boolean(filter.betweenTime);

    if (hasShowTime && !isDateString(filter.showTime)) {
      throw new BadRequestException('showTime must be a valid date');
    }
    if (hasBetweenTime && !isDateString(filter.betweenTime)) {
      throw new BadRequestException('betweenTime must be a valid date');
    }

    if (hasShowTime || hasBetweenTime) {
      const targetDate = hasShowTime ? new Date(filter.showTime) : undefined;
      const currentDate = hasBetweenTime
        ? new Date(filter.betweenTime)
        : new Date();

      if (currentDate && targetDate && currentDate > targetDate) {
        throw new BadRequestException(
          'betweenTime must be before or equal to showTime',
        );
      }

      if (currentDate && targetDate) {
        Q.andWhere('movie.showtime BETWEEN :currentDate AND :targetDate', {
          currentDate,
          targetDate,
        });
      } else if (currentDate) {
        Q.andWhere('movie.showtime >= :currentDate', { currentDate });
      } else {
        Q.andWhere('movie.showtime <= :targetDate', { targetDate });
      }
    }

    // search with movie name
    if (filter.name) {
      Q.andWhere('LOWER(movie.title) LIKE LOWER(:search)', {
        search: `%${filter.name}%`,
      });
    }

    const result = await pagination(Q, page, limit);

    return {
      ...result,
      data: result.data.map((movie) =>
        this.mediaService.withPublicPoster(movie),
      ),
    };
  }

  async findOne(id: number) {
    const movie = await this.movieRepo
      .createQueryBuilder('movie')
      .leftJoinAndSelect('movie.poster', 'poster')
      .leftJoinAndSelect('movie.category', 'category')
      .where('movie.id = :id', { id })
      .select([
        'movie.id',
        'movie.title',
        'movie.slug',
        'movie.discription',
        'movie.showtime',
        'movie.rows',
        'movie.seatsPerRow',
        'movie.seats',
        'movie.reservs',
        'movie.price',
        'movie.createdAt',
        'category.id',
        'category.name',
        'poster.id',
        'poster.url',
        'poster.lowUrl',
        'poster.cloudId',
        'poster.lowCloudId',
        'poster.format',
      ])
      .getOne();

    if (!movie) throw new NotFoundException('movie not found');

    return this.mediaService.withPublicPoster(movie);
  }

  async update(id: number, updateMovieDto: UpdateMovieDto) {
    const movie = await this.findOne(id);

    if (updateMovieDto.categoryId) {
      const category = await this.categoryService.findOne(
        updateMovieDto.categoryId,
      );
      if (!category) throw new NotFoundException('category not found');
    }

    const layout = this.resolveUpdateLayout(movie, updateMovieDto);
    if (layout) {
      const currentLayout = resolveMovieLayout(movie);
      const layoutChanged =
        layout.rows !== currentLayout.rows ||
        layout.seatsPerRow !== currentLayout.seatsPerRow;
      if (layoutChanged) await this.assertLayoutChangeAllowed(movie, layout);
    }

    const payload = {
      ...updateMovieDto,
      ...(layout ?? {}),
      ...(updateMovieDto.title !== undefined
        ? { slug: this.buildSlug(updateMovieDto.title) }
        : {}),
    };

    try {
      await this.movieRepo.update(id, payload);
    } catch (error) {
      if (error?.code === '23505') {
        throw new ConflictException('movie slug already exists');
      }
      throw error;
    }

    return this.findOne(id);
  }

  async getSeatMap(id: number) {
    const movie = await this.movieRepo.findOne({
      where: { id },
      select: ['id', 'rows', 'seatsPerRow', 'seats'],
    });

    if (!movie) throw new NotFoundException('movie not found');

    const layout = resolveMovieLayout(movie);
    const orderRepo = this.movieRepo.manager.getRepository(Order);
    const reservatRepo = this.movieRepo.manager.getRepository(Reservat);

    const [pendingOrders, reservats] = await Promise.all([
      orderRepo.find({
        where: {
          movieId: id,
          status: OrderStatus.PENDING,
          expiresAt: MoreThan(new Date()),
        },
        select: ['id', 'seatLabels'],
      }),
      reservatRepo.find({
        where: { movieId: id },
        select: ['id', 'seatLabels'],
      }),
    ]);

    const reservedLabels = new Set(
      reservats.flatMap((reservat) => reservat.seatLabels ?? []),
    );
    const pendingLabels = new Set(
      pendingOrders.flatMap((order) => order.seatLabels ?? []),
    );

    const seats: Array<{
      label: string;
      row: string;
      column: number;
      status: 'available' | 'pending' | 'reserved';
    }> = [];

    for (let rowIndex = 0; rowIndex < layout.rows; rowIndex += 1) {
      for (let column = 1; column <= layout.seatsPerRow; column += 1) {
        const label = seatLabel(rowIndex, column);
        seats.push({
          label,
          row: rowLetter(rowIndex),
          column,
          status: reservedLabels.has(label)
            ? 'reserved'
            : pendingLabels.has(label)
              ? 'pending'
              : 'available',
        });
      }
    }

    return {
      movieId: movie.id,
      rows: layout.rows,
      seatsPerRow: layout.seatsPerRow,
      seats,
    };
  }

  async updatePoster(id: number, file: BufferedUpload) {
    if (!file) throw new BadRequestException('new poster should be provide');

    const movie = await this.findOne(id);
    const oldPosterCloudId = movie.poster?.cloudId;
    const newPoster = await this.mediaService.create(file);

    let savedMovie: Movie;
    try {
      savedMovie = await this.movieRepo.save({ ...movie, poster: newPoster });
    } catch (error) {
      await this.mediaService.delete(newPoster.cloudId);
      throw error;
    }

    if (oldPosterCloudId) {
      await this.mediaService.delete(oldPosterCloudId);
    }

    return this.mediaService.withPublicPoster(savedMovie);
  }

  async remove(id: number) {
    const movie = await this.findOne(id);
    const result = await this.movieRepo.delete({ id });

    if (movie.poster?.cloudId) {
      await this.mediaService.delete(movie.poster.cloudId);
    }

    return result;
  }
}
