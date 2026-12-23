import { hash } from 'bcrypt';
import { DataSource } from 'typeorm';
import dataSource from '../data-source';
import { RoleType } from '../../modules/auth/enums/roleType.enum';
import { Category } from '../../modules/category/entities/category.entity';
import { Media } from '../../modules/media/entities/media.entity';
import { Movie } from '../../modules/movies/entities/movie.entity';
import { Order } from '../../modules/order/entities/order.entity';
import { OrderStatus } from '../../modules/order/enums/order-status.enum';
import { Reservat } from '../../modules/reservat/entities/reservat.entity';
import { User } from '../../modules/users/entities/user.entity';
import {
  DEFAULT_SEATS_PER_ROW,
  generateSeatLabels,
} from '../../modules/movies/utils/seat-layout';
import { PAYMENT_WINDOW_MINUTES } from '../../modules/order/order.constants';
import {
  CATEGORY_SEEDS,
  MOVIE_SEEDS,
  MovieSeed,
  ORDER_SEEDS,
  SeedResult,
  TMDB_IMAGE_BASE_URL,
  USER_SEEDS,
} from './seed-data';

export function buildPosterUrls(posterPath: string) {
  return {
    url: `${TMDB_IMAGE_BASE_URL}/w500${posterPath}`,
    lowUrl: `${TMDB_IMAGE_BASE_URL}/w185${posterPath}`,
  };
}

export function resolveShowtime(seed: MovieSeed, now = new Date()) {
  const showtime = new Date(now);
  showtime.setDate(showtime.getDate() + seed.showtimeDayOffset);
  showtime.setHours(seed.showtimeHour, seed.showtimeMinute, 0, 0);
  return showtime;
}

export async function seedDatabase(
  dataSource: DataSource,
): Promise<SeedResult> {
  const result: SeedResult = {
    categoriesCreated: 0,
    categoriesUpdated: 0,
    mediaCreated: 0,
    moviesCreated: 0,
    moviesSkipped: 0,
    usersCreated: 0,
    usersSkipped: 0,
    ordersCreated: 0,
    ordersSkipped: 0,
    reservatsCreated: 0,
  };

  await dataSource.transaction(async (manager) => {
    const categoryRepo = manager.getRepository(Category);
    const mediaRepo = manager.getRepository(Media);
    const movieRepo = manager.getRepository(Movie);
    const orderRepo = manager.getRepository(Order);
    const reservatRepo = manager.getRepository(Reservat);
    const userRepo = manager.getRepository(User);
    const categoriesBySlug = new Map<string, Category>();
    const moviesBySlug = new Map<string, Movie>();
    const usersByEmail = new Map<string, User>();
    const passwordHashes = new Map<string, string>();
    const usedSeatLabelsByMovie = new Map<number, Set<string>>();

    const getUsedSeatLabels = (movieId: number) => {
      let used = usedSeatLabelsByMovie.get(movieId);
      if (!used) {
        used = new Set<string>();
        usedSeatLabelsByMovie.set(movieId, used);
      }
      return used;
    };

    for (const reservat of await reservatRepo.find({
      select: ['movieId', 'seatLabels'],
    })) {
      const used = getUsedSeatLabels(reservat.movieId);
      (reservat.seatLabels ?? []).forEach((label) => used.add(label));
    }
    for (const order of await orderRepo.find({
      select: ['movieId', 'seatLabels'],
    })) {
      const used = getUsedSeatLabels(order.movieId);
      (order.seatLabels ?? []).forEach((label) => used.add(label));
    }

    const allocateSeatLabels = (movie: Movie, seats: number) => {
      const layout = {
        rows: movie.rows,
        seatsPerRow: movie.seatsPerRow,
      };
      const used = getUsedSeatLabels(movie.id);
      const seatLabels = generateSeatLabels(layout)
        .filter((label) => !used.has(label))
        .slice(0, seats);

      if (seatLabels.length < seats) {
        throw new Error(
          `Not enough available seats on movie "${movie.slug}" for ${seats} seats`,
        );
      }

      seatLabels.forEach((label) => used.add(label));
      return seatLabels;
    };

    const hashPassword = async (password: string) => {
      const cached = passwordHashes.get(password);
      if (cached) return cached;

      const hashed = await hash(password, 10);
      passwordHashes.set(password, hashed);
      return hashed;
    };

    for (const categorySeed of CATEGORY_SEEDS) {
      let category = await categoryRepo.findOne({
        where: { slug: categorySeed.slug },
      });

      if (!category) {
        category = await categoryRepo.save(categoryRepo.create(categorySeed));
        result.categoriesCreated += 1;
      } else if (category.name !== categorySeed.name) {
        category.name = categorySeed.name;
        category = await categoryRepo.save(category);
        result.categoriesUpdated += 1;
      }

      categoriesBySlug.set(category.slug, category);
    }

    for (const movieSeed of MOVIE_SEEDS) {
      const existing = await movieRepo.findOne({
        where: { slug: movieSeed.slug },
      });

      if (existing) {
        result.moviesSkipped += 1;
        moviesBySlug.set(existing.slug, existing);
        continue;
      }

      const category = categoriesBySlug.get(movieSeed.categorySlug);
      if (!category) {
        throw new Error(
          `Unknown category "${movieSeed.categorySlug}" for movie "${movieSeed.title}"`,
        );
      }

      const { url, lowUrl } = buildPosterUrls(movieSeed.posterPath);
      const poster = await mediaRepo.save(
        mediaRepo.create({
          url,
          lowUrl,
          cloudId: `seeded-posters/${movieSeed.slug}.jpg`,
          lowCloudId: `seeded-posters/low/${movieSeed.slug}.jpg`,
          format: 'image/jpeg',
        }),
      );
      result.mediaCreated += 1;

      const rows = Math.ceil(movieSeed.seats / DEFAULT_SEATS_PER_ROW);
      const movie = await movieRepo.save(
        movieRepo.create({
          title: movieSeed.title,
          slug: movieSeed.slug,
          discription: movieSeed.discription,
          showtime: resolveShowtime(movieSeed),
          categoryId: category.id,
          poster,
          rows,
          seatsPerRow: DEFAULT_SEATS_PER_ROW,
          seats: rows * DEFAULT_SEATS_PER_ROW,
          price: movieSeed.price,
          reservs: 0,
        }),
      );
      moviesBySlug.set(movie.slug, movie);
      result.moviesCreated += 1;
    }

    const userSeeds = USER_SEEDS.map((seed) => {
      if (seed.role !== RoleType.ADMIN) return seed;

      return {
        ...seed,
        name: process.env.ADMIN_NAME || seed.name,
        email: process.env.ADMIN_EMAIL || seed.email,
        password: process.env.ADMIN_PASSWORD || seed.password,
      };
    });

    for (const userSeed of userSeeds) {
      let user = await userRepo.findOne({
        where: { email: userSeed.email },
      });

      if (!user) {
        user = await userRepo.save(
          userRepo.create({
            name: userSeed.name,
            email: userSeed.email,
            password: await hashPassword(userSeed.password),
            role: userSeed.role,
          }),
        );
        result.usersCreated += 1;
      } else {
        result.usersSkipped += 1;
      }

      usersByEmail.set(user.email, user);
    }

    for (const orderSeed of ORDER_SEEDS) {
      const user = usersByEmail.get(orderSeed.userEmail);
      if (!user) {
        throw new Error(
          `Unknown user "${orderSeed.userEmail}" for order on movie "${orderSeed.movieSlug}"`,
        );
      }

      const movie = moviesBySlug.get(orderSeed.movieSlug);
      if (!movie) {
        throw new Error(
          `Unknown movie "${orderSeed.movieSlug}" for order of "${orderSeed.userEmail}"`,
        );
      }

      const existingOrder = await orderRepo.findOne({
        where: {
          userId: user.id,
          movieId: movie.id,
          status: orderSeed.status,
        },
      });

      if (existingOrder) {
        result.ordersSkipped += 1;
        continue;
      }

      const seatLabels = allocateSeatLabels(movie, orderSeed.seats);
      const expiresAt =
        orderSeed.status === OrderStatus.PENDING ||
        orderSeed.status === OrderStatus.FAILED
          ? new Date(Date.now() + PAYMENT_WINDOW_MINUTES * 60 * 1000)
          : null;

      let reservat: Reservat | null = null;
      if (orderSeed.status === OrderStatus.SUCCESSED) {
        reservat = await reservatRepo.save(
          reservatRepo.create({
            userId: user.id,
            movieId: movie.id,
            seats: orderSeed.seats,
            seatLabels,
          }),
        );
        movie.reservs += orderSeed.seats;
        await movieRepo.save(movie);
        result.reservatsCreated += 1;
      }

      await orderRepo.save(
        orderRepo.create({
          userId: user.id,
          movieId: movie.id,
          status: orderSeed.status,
          seats: orderSeed.seats,
          seatLabels,
          total: movie.price * orderSeed.seats,
          reservatId: reservat?.id ?? null,
          expiresAt,
        }),
      );
      result.ordersCreated += 1;
    }
  });

  return result;
}

async function main() {
  const shouldInitialize = !dataSource.isInitialized;
  if (shouldInitialize) {
    await dataSource.initialize();
  }

  try {
    const result = await seedDatabase(dataSource);
    console.log(
      [
        'Database seed complete:',
        `${result.categoriesCreated} categories created`,
        `${result.categoriesUpdated} categories updated`,
        `${result.mediaCreated} media created`,
        `${result.moviesCreated} movies created`,
        `${result.moviesSkipped} movies skipped (already present)`,
        `${result.usersCreated} users created`,
        `${result.usersSkipped} users skipped (already present)`,
        `${result.ordersCreated} orders created`,
        `${result.ordersSkipped} orders skipped (already present)`,
        `${result.reservatsCreated} reservats created`,
      ].join(' '),
    );
  } finally {
    if (shouldInitialize && dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Database seeding failed:', error);
    process.exitCode = 1;
  });
}
