import {
  BadRequestException,
  ConflictException,
  forwardRef,
  GoneException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Order } from './entities/order.entity';
import { In, IsNull, LessThanOrEqual, MoreThan, Repository } from 'typeorm';
import type { JwtPayload } from '../auth/dto/jwt-payload.dto';
import { OrderStatus } from './enums/order-status.enum';
import { PaymentService } from '../payment/payment.service';
import { ReservatService } from '../reservat/reservat.service';
import { EmailsService } from '../emails/emails.service';
import { createOrderTemp } from '../emails/templates';
import { Movie } from '../movies/entities/movie.entity';
import { Reservat } from '../reservat/entities/reservat.entity';
import { pagination } from 'src/common/pagination/pagination';
import {
  findInvalidSeatLabels,
  resolveMovieLayout,
} from '../movies/utils/seat-layout';
import { PAYMENT_WINDOW_MINUTES } from './order.constants';
import { MediaService } from '../media/media.service';

const ACTIVE_ORDER_STATUSES = [OrderStatus.PENDING, OrderStatus.SUCCESSED];
const PAYABLE_ORDER_STATUSES = [OrderStatus.PENDING, OrderStatus.FAILED];

const isExpired = (order: Pick<Order, 'expiresAt'>, now: Date): boolean =>
  !order.expiresAt || new Date(order.expiresAt).getTime() <= now.getTime();

@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @Inject(forwardRef(() => PaymentService))
    private readonly paymentService: PaymentService,
    private readonly reservateService: ReservatService,
    private readonly emailsService: EmailsService,
    private readonly mediaService: MediaService,
  ) {}

  async create({ movieId, seatLabels }: CreateOrderDto, user: JwtPayload) {
    const now = new Date();
    const { order, movie, stalePaymentIds } =
      await this.orderRepo.manager.transaction(async (manager) => {
        const movieRepo = manager.getRepository(Movie);
        const orderRepo = manager.getRepository(Order);
        const reservatRepo = manager.getRepository(Reservat);

        // Serialize all seat-sensitive operations for this movie.
        const movie = await movieRepo.findOne({
          where: { id: movieId },
          relations: ['poster'],
          lock: { mode: 'pessimistic_write', tables: ['movie'] },
        });

        if (!movie) throw new NotFoundException('movie not found');

        const relatedOrders = await orderRepo.find({
          where: {
            userId: user.id,
            movieId,
            status: In([...ACTIVE_ORDER_STATUSES, OrderStatus.FAILED]),
          },
          select: ['id', 'status', 'expiresAt', 'paymentId'],
        });

        if (
          relatedOrders.some((order) => order.status === OrderStatus.SUCCESSED)
        )
          throw new ConflictException(
            'movie already has an active order; complete payment or cancel it',
          );

        if (
          relatedOrders.some(
            (order) =>
              order.status === OrderStatus.PENDING && !isExpired(order, now),
          )
        )
          throw new ConflictException(
            'movie already has an active order; complete payment or cancel it',
          );

        const expiredOrders = relatedOrders.filter(
          (order) =>
            (order.status === OrderStatus.PENDING ||
              order.status === OrderStatus.FAILED) &&
            isExpired(order, now),
        );

        if (expiredOrders.length) {
          await orderRepo.update(
            {
              id: In(expiredOrders.map((order) => order.id)),
              status: In([OrderStatus.PENDING, OrderStatus.FAILED]),
            },
            { status: OrderStatus.CANCELED },
          );
        }

        const stalePaymentIds = expiredOrders
          .map((order) => order.paymentId)
          .filter(Boolean);

        if (new Date(movie.showtime).getTime() <= now.getTime())
          throw new GoneException('reservation time is over');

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

        const pendingOrders = await orderRepo.find({
          where: {
            movieId,
            status: OrderStatus.PENDING,
            expiresAt: MoreThan(now),
          },
          select: ['id', 'seatLabels'],
        });
        const reservats = await reservatRepo.find({
          where: { movieId },
          select: ['id', 'seatLabels'],
        });

        const pendingSeats = pendingOrders.reduce(
          (total, order) => total + (order.seatLabels?.length ?? 0),
          0,
        );
        const availableSeats = movie.seats - movie.reservs - pendingSeats;
        if (availableSeats < seatLabels.length)
          throw new BadRequestException(
            `not enough seats, only ${Math.max(availableSeats, 0)} available`,
          );

        const occupiedLabels = new Set([
          ...pendingOrders.flatMap((order) => order.seatLabels ?? []),
          ...reservats.flatMap((reservat) => reservat.seatLabels ?? []),
        ]);
        const takenLabels = seatLabels.filter((label) =>
          occupiedLabels.has(label),
        );
        if (takenLabels.length)
          throw new ConflictException(
            `seats already taken: ${takenLabels.join(', ')}`,
          );

        const seats = seatLabels.length;
        const expiresAt = new Date(
          now.getTime() + PAYMENT_WINDOW_MINUTES * 60 * 1000,
        );
        const createdOrder = await orderRepo.save(
          orderRepo.create({
            movieId,
            userId: user.id,
            total: movie.price * seats,
            seats,
            seatLabels,
            expiresAt,
            status: OrderStatus.PENDING,
          }),
        );

        return { order: createdOrder, movie, stalePaymentIds };
      });

    await this.cancelStalePayments(stalePaymentIds);

    this.emailsService.sendEmail({
      to: user.email,
      subject: 'create order',
      html: createOrderTemp(
        order.id,
        this.mediaService.withPublicPoster(movie),
        user.name,
        order.seatLabels,
        order.expiresAt,
      ),
    });

    return {
      id: order.id,
      movieId: order.movieId,
      seats: order.seats,
      seatLabels: order.seatLabels,
      total: order.total,
      status: order.status,
      expiresAt: order.expiresAt,
      createdAt: order.createdAt,
    };
  }

  async expireOverdueOrders(now: Date = new Date(), batchSize = 100) {
    let expiredCount = 0;

    for (let batch = 0; batch < 10; batch += 1) {
      const overdueOrders = await this.orderRepo.find({
        where: [
          { status: OrderStatus.PENDING, expiresAt: LessThanOrEqual(now) },
          { status: OrderStatus.FAILED, expiresAt: LessThanOrEqual(now) },
          { status: OrderStatus.PENDING, expiresAt: IsNull() },
          { status: OrderStatus.FAILED, expiresAt: IsNull() },
        ],
        select: ['id', 'paymentId', 'status'],
        take: batchSize,
        order: { id: 'ASC' },
      });

      if (!overdueOrders.length) break;

      const orderIds = overdueOrders.map((order) => order.id);
      const result = await this.orderRepo.update(
        { id: In(orderIds), status: In(PAYABLE_ORDER_STATUSES) },
        { status: OrderStatus.CANCELED },
      );
      const affected = result.affected ?? 0;
      expiredCount += affected;

      // Only cancel payments for orders we actually canceled in this batch
      // (a concurrent webhook may have moved one to SUCCESSED meanwhile).
      let canceledOrders = overdueOrders;
      if (affected < overdueOrders.length) {
        canceledOrders = affected
          ? await this.orderRepo.find({
              where: { id: In(orderIds), status: OrderStatus.CANCELED },
              select: ['id', 'paymentId'],
            })
          : [];
      }

      const paymentIds = canceledOrders
        .map((order) => order.paymentId)
        .filter(Boolean);

      await Promise.all(
        paymentIds.map(async (paymentId) => {
          try {
            await this.paymentService.cancelPayment(paymentId);
          } catch (error) {
            const order = canceledOrders.find(
              (candidate) => candidate.paymentId === paymentId,
            );
            console.error(
              `failed to cancel payment ${paymentId} for expired order ${order?.id}`,
              error?.message ?? error,
            );
          }
        }),
      );

      if (overdueOrders.length < batchSize) break;
    }

    return expiredCount;
  }

  findAll(user: JwtPayload, page: number = 1, limit: number = 10) {
    const Q = this.orderRepo
      .createQueryBuilder('ord')
      .leftJoinAndSelect('ord.movie', 'movie')
      .leftJoinAndSelect('movie.poster', 'poster')
      .where('ord.userId = :userId', { userId: user.id })
      .orderBy('ord.createdAt', 'DESC')
      .select([
        'ord.id',
        'ord.seats',
        'ord.seatLabels',
        'ord.total',
        'ord.status',
        'ord.expiresAt',
        'ord.reservatId',
        'ord.movieId',
        'ord.createdAt',
        'ord.updatedAt',
        'ord.paymentId',
        'movie.id',
        'movie.title',
        'movie.slug',
        'movie.discription',
        'movie.showtime',
        'movie.price',
        'poster.id',
        'poster.url',
        'poster.lowUrl',
      ]);

    return pagination(Q, page, limit).then((result) => ({
      ...result,
      data: result.data.map((order) =>
        this.mediaService.withPublicMoviePoster(order),
      ),
    }));
  }

  findAllForAdmin(page: number, limit: number, status?: OrderStatus) {
    const query = this.orderRepo
      .createQueryBuilder('ord')
      .leftJoin('ord.user', 'customer')
      .leftJoin('ord.movie', 'movie')
      .select([
        'ord.id',
        'ord.userId',
        'ord.movieId',
        'ord.seats',
        'ord.seatLabels',
        'ord.total',
        'ord.status',
        'ord.createdAt',
        'ord.expiresAt',
        'ord.paymentId',
        'ord.reservatId',
        'customer.id',
        'customer.name',
        'customer.email',
        'movie.id',
        'movie.title',
        'movie.showtime',
      ])
      .orderBy({ 'ord.createdAt': 'DESC', 'ord.id': 'DESC' });

    if (status) query.where('ord.status = :status', { status });
    return pagination(query, page, limit);
  }

  async findOne(id: number, userId: number) {
    if (!userId) throw new NotFoundException('order not found');

    const order = await this.orderRepo
      .createQueryBuilder('ord')
      .leftJoinAndSelect('ord.movie', 'movie')
      .where('ord.id = :id AND ord.userId = :userId', { id, userId })
      .select([
        'ord.id',
        'ord.seats',
        'ord.seatLabels',
        'ord.total',
        'ord.status',
        'ord.expiresAt',
        'ord.reservatId',
        'ord.movieId',
        'ord.createdAt',
        'ord.updatedAt',
        'ord.paymentId',
        'movie.id',
        'movie.title',
        'movie.slug',
        'movie.discription',
        'movie.showtime',
        'movie.seats',
        'movie.reservs',
        'movie.price',
      ])
      .getOne();

    if (!order) throw new NotFoundException('order not found');

    return order;
  }

  async attachPayment(id: number, paymentId: string) {
    const result = await this.orderRepo.update(
      { id, status: In(PAYABLE_ORDER_STATUSES) },
      { paymentId },
    );

    if (!result.affected) {
      const order = await this.assertOrderExists(id);
      throw new ConflictException(
        `cannot attach payment to order with status ${order.status}`,
      );
    }
  }

  async markSucceeded(id: number, reservatId: number) {
    const result = await this.orderRepo.update(
      { id, status: In(PAYABLE_ORDER_STATUSES) },
      { status: OrderStatus.SUCCESSED, reservatId },
    );

    if (!result.affected) {
      const order = await this.assertOrderExists(id);
      if (order.status === OrderStatus.SUCCESSED)
        throw new ConflictException('order already paid');
      throw new ConflictException(
        `cannot change order status from ${order.status} to ${OrderStatus.SUCCESSED}`,
      );
    }
  }

  async markFailed(id: number) {
    const result = await this.orderRepo.update(
      { id, status: OrderStatus.PENDING },
      { status: OrderStatus.FAILED },
    );

    if (!result.affected) {
      const order = await this.assertOrderExists(id);
      if (order.status === OrderStatus.FAILED) return;
      throw new ConflictException(
        `cannot change order status from ${order.status} to ${OrderStatus.FAILED}`,
      );
    }
  }

  async markCanceled(id: number) {
    const result = await this.orderRepo.update(
      { id, status: In([OrderStatus.PENDING, OrderStatus.FAILED]) },
      { status: OrderStatus.CANCELED },
    );

    if (!result.affected) {
      const order = await this.assertOrderExists(id);
      if (order.status === OrderStatus.CANCELED) return;
      throw new ConflictException(
        `cannot change order status from ${order.status} to ${OrderStatus.CANCELED}`,
      );
    }
  }

  async cancelForAdmin(id: number) {
    const order = await this.orderRepo.findOne({
      where: { id },
      select: ['id', 'status', 'paymentId'],
    });
    if (!order) throw new NotFoundException('order not found');
    const canceled = { id, status: OrderStatus.CANCELED };
    if (order.status === OrderStatus.CANCELED) return canceled;

    // Keep gateway calls outside database locks. Refund retries use the payment ID.
    if (order.paymentId)
      await this.paymentService.cancelPayment(order.paymentId);

    return this.orderRepo.manager.transaction(async (manager) => {
      const orders = manager.getRepository(Order);
      // A webhook may have fulfilled or canceled the order during the gateway call.
      const current = await orders.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!current) throw new NotFoundException('order not found');
      if (current.status === OrderStatus.CANCELED) return canceled;
      if (current.paymentId !== order.paymentId)
        throw new ConflictException('payment changed; retry cancellation');

      if (current.reservatId) {
        await this.reservateService.removeInTransaction(
          manager,
          current.reservatId,
          current.userId,
        );
      }
      await orders.update(id, {
        status: OrderStatus.CANCELED,
        reservatId: null,
      });
      return canceled;
    });
  }

  async remove(id: number, user: JwtPayload) {
    const order = await this.findOne(id, user.id);

    if (order.paymentId)
      await this.paymentService.cancelPayment(order.paymentId);

    if (order.reservatId)
      await this.reservateService.remove(order.reservatId, user.id);

    await this.orderRepo.delete({ id, userId: user.id });

    return { msg: 'order has been removed' };
  }

  private async cancelStalePayments(paymentIds: string[]) {
    for (const paymentId of paymentIds) {
      try {
        await this.paymentService.cancelPayment(paymentId);
      } catch (error) {
        console.error(
          `failed to cancel stale payment ${paymentId}`,
          error?.message ?? error,
        );
      }
    }
  }

  private async assertOrderExists(id: number) {
    const order = await this.orderRepo.findOne({
      where: { id },
      select: ['id', 'status'],
    });
    if (!order) throw new NotFoundException('order not found');
    return order;
  }
}
