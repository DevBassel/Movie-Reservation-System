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
import { In, Repository } from 'typeorm';
import type { JwtPayload } from '../auth/dto/jwt-payload.dto';
import { OrderStatus } from './enums/order-status.enum';
import { PaymentService } from '../payment/payment.service';
import { ReservatService } from '../reservat/reservat.service';
import { EmailsService } from '../emails/emails.service';
import { createOrderTemp } from '../emails/templates';
import { Movie } from '../movies/entities/movie.entity';
import { pagination } from 'src/common/pagination/pagination';

const ACTIVE_ORDER_STATUSES = [OrderStatus.PENDING, OrderStatus.SUCCESSED];
const PAYABLE_ORDER_STATUSES = [OrderStatus.PENDING, OrderStatus.FAILED];

@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @Inject(forwardRef(() => PaymentService))
    private readonly paymentService: PaymentService,
    private readonly reservateService: ReservatService,
    private readonly emailsService: EmailsService,
  ) {}

  async create({ movieId, seats }: CreateOrderDto, user: JwtPayload) {
    const { order, movie } = await this.orderRepo.manager.transaction(
      async (manager) => {
        const movieRepo = manager.getRepository(Movie);
        const orderRepo = manager.getRepository(Order);

        // Serialize all seat-sensitive operations for this movie.
        const movie = await movieRepo.findOne({
          where: { id: movieId },
          relations: ['poster'],
          lock: { mode: 'pessimistic_write', tables: ['movie'] },
        });

        if (!movie) throw new NotFoundException('movie not found');

        const existingOrder = await orderRepo.existsBy({
          userId: user.id,
          movieId,
          status: In(ACTIVE_ORDER_STATUSES),
        });

        if (existingOrder)
          throw new ConflictException(
            'movie already has an active order; complete payment or cancel it',
          );

        if (new Date(movie.showtime).getTime() <= Date.now())
          throw new GoneException('reservation time is over');

        const pendingSeatsResult = await orderRepo
          .createQueryBuilder('o')
          .select('COALESCE(SUM(o.seats), 0)', 'seats')
          .where('o.movieId = :movieId', { movieId })
          .andWhere('o.status = :status', { status: OrderStatus.PENDING })
          .getRawOne<{ seats: string }>();

        const pendingSeats = Number(pendingSeatsResult?.seats ?? 0);
        const availableSeats = movie.seats - movie.reservs - pendingSeats;
        if (availableSeats < seats)
          throw new BadRequestException(
            `not enough seats, only ${Math.max(availableSeats, 0)} available`,
          );

        const createdOrder = await orderRepo.save(
          orderRepo.create({
            movieId,
            userId: user.id,
            total: movie.price * seats,
            seats,
            status: OrderStatus.PENDING,
          }),
        );

        return { order: createdOrder, movie };
      },
    );

    this.emailsService.sendEmail({
      to: user.email,
      subject: 'create order',
      html: createOrderTemp(order.id, movie, user.name),
    });

    return {
      id: order.id,
      movieId: order.movieId,
      seats: order.seats,
      total: order.total,
      status: order.status,
      createdAt: order.createdAt,
    };
  }

  findAll(user: JwtPayload, page: number = 1, limit: number = 10) {
    const Q = this.orderRepo
      .createQueryBuilder('ord')
      .where('ord.userId = :userId', { userId: user.id })
      .orderBy('ord.createdAt', 'DESC')
      .select([
        'ord.id',
        'ord.seats',
        'ord.total',
        'ord.status',
        'ord.reservatId',
        'ord.movieId',
        'ord.createdAt',
        'ord.updatedAt',
        'ord.paymentId',
      ]);

    return pagination(Q, page, limit);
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
        'ord.total',
        'ord.status',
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

  async remove(id: number, user: JwtPayload) {
    const order = await this.findOne(id, user.id);

    if (order.paymentId)
      await this.paymentService.cancelPayment(order.paymentId);

    if (order.reservatId)
      await this.reservateService.remove(order.reservatId, user.id);

    await this.orderRepo.delete({ id, userId: user.id });

    return { msg: 'order has been removed' };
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
