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
import { Repository } from 'typeorm';
import { MediaService } from '../media/media.service';
import { CategoryService } from '../category/category.service';
import { pagination } from 'src/common/pagination/pagination';
import { MoviesFilter } from './interfaces/movies-filters.interface';
import { isDateString } from 'class-validator';
import { slugify } from 'src/common/utils/slugify';
import type { BufferedUpload } from 'src/common/storage/interfaces/buffered-upload.interface';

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

  async create(createMovieDto: CreateMovieDto, poster: BufferedUpload) {
    const checkCategory = await this.categoryService.findOne(
      createMovieDto.categoryId,
    );

    if (!checkCategory) throw new NotFoundException('category not found');

    const slug = this.buildSlug(createMovieDto.title);
    const media = await this.mediaService.create(poster);

    try {
      return await this.movieRepo.save({
        ...createMovieDto,
        slug,
        poster: media,
      });
    } catch (error) {
      await this.mediaService.delete(media.cloudId);
      if (error?.code === '23505') {
        throw new ConflictException('movie slug already exists');
      }
      throw error;
    }
  }

  findAll(page: number, limit: number, filter: MoviesFilter) {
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

    return pagination(Q, page, limit);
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

    return movie;
  }

  async update(id: number, updateMovieDto: UpdateMovieDto) {
    await this.findOne(id);

    if (updateMovieDto.categoryId) {
      const category = await this.categoryService.findOne(
        updateMovieDto.categoryId,
      );
      if (!category) throw new NotFoundException('category not found');
    }

    const payload = {
      ...updateMovieDto,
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

    return savedMovie;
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
