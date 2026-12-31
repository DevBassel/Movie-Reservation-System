import {
  BadRequestException,
  ConflictException,
  GoneException,
  NotFoundException,
} from '@nestjs/common';
import { OrderService } from '../order.service';
import { Order } from '../entities/order.entity';
import { Movie } from '../../movies/entities/movie.entity';
import { Reservat } from '../../reservat/entities/reservat.entity';
import { OrderStatus } from '../enums/order-status.enum';
import { CreateOrderDto } from '../dto/create-order.dto';
import type { JwtPayload } from '../../auth/dto/jwt-payload.dto';

const USER: JwtPayload = {
  id: 1,
  name: 'bassel',
  email: 'bassel@gmail.com',
  role: 'user',
};

const ORDER_MOCK: CreateOrderDto = {
  movieId: 2,
  seatLabels: ['A3', 'A4'],
};

const MOVIE = {
  id: ORDER_MOCK.movieId,
  title: 'Movie',
  discription: 'Description',
  showtime: new Date(Date.now() + 60 * 60 * 1000),
  rows: 1,
  seatsPerRow: 10,
  seats: 10,
  reservs: 2,
  price: 20,
  poster: { url: 'https://example.com/poster.webp' },
} as unknown as Movie;

const EXPIRES_AT = new Date(Date.now() + 10 * 60 * 1000);

const ORDER = {
  id: 3,
  movieId: ORDER_MOCK.movieId,
  userId: USER.id,
  total: 40,
  seats: ORDER_MOCK.seatLabels.length,
  seatLabels: ORDER_MOCK.seatLabels,
  expiresAt: EXPIRES_AT,
  status: OrderStatus.PENDING,
  paymentId: null,
  reservatId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
} as Order;

describe('OrderService', () => {
  let service: OrderService;
  let orderRepo: any;
  let movieRepo: any;
  let reservatRepo: any;
  let manager: any;
  let paymentService: any;
  let reservatService: any;
  let emailsService: any;
  let mediaService: any;

  const mockSeatLookups = (
    pendingOrders: any[] = [],
    reservats: any[] = [],
  ) => {
    orderRepo.find
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(pendingOrders);
    reservatRepo.find.mockResolvedValueOnce(reservats);
  };

  beforeEach(async () => {
    orderRepo = {
      find: jest.fn(),
      createQueryBuilder: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    movieRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
    };
    reservatRepo = {
      find: jest.fn(),
    };
    manager = {
      getRepository: jest.fn((entity) => {
        if (entity === Movie) return movieRepo;
        if (entity === Reservat) return reservatRepo;
        return orderRepo;
      }),
    };
    orderRepo.manager = {
      transaction: jest.fn(async (cb) => cb(manager)),
    };
    paymentService = { cancelPayment: jest.fn().mockResolvedValue(undefined) };
    reservatService = { remove: jest.fn(), removeInTransaction: jest.fn() };
    emailsService = { sendEmail: jest.fn() };
    mediaService = {
      withPublicPoster: jest.fn((entity) => entity),
      withPublicMoviePoster: jest.fn((entity) => entity),
    };

    service = new OrderService(
      orderRepo,
      paymentService,
      reservatService,
      emailsService,
      mediaService,
    );
  });

  it('service should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('locks movie row and creates pending order with seats and expiry', async () => {
      movieRepo.findOne.mockResolvedValue(MOVIE);
      mockSeatLookups();
      orderRepo.create.mockImplementation((data) => ({ ...data }));
      orderRepo.save.mockResolvedValue(ORDER);

      const result = await service.create(ORDER_MOCK, USER);

      expect(movieRepo.findOne).toHaveBeenCalledWith({
        where: { id: ORDER_MOCK.movieId },
        relations: ['poster'],
        lock: { mode: 'pessimistic_write', tables: ['movie'] },
      });
      const savedPayload = orderRepo.save.mock.calls[0][0];
      expect(savedPayload).toEqual(
        expect.objectContaining({
          movieId: ORDER_MOCK.movieId,
          userId: USER.id,
          seats: ORDER_MOCK.seatLabels.length,
          seatLabels: ORDER_MOCK.seatLabels,
          total: MOVIE.price * ORDER_MOCK.seatLabels.length,
          status: OrderStatus.PENDING,
        }),
      );
      expect(savedPayload.expiresAt).toBeInstanceOf(Date);
      const ttl = savedPayload.expiresAt.getTime() - Date.now();
      expect(ttl).toBeGreaterThan(9 * 60 * 1000);
      expect(ttl).toBeLessThanOrEqual(10 * 60 * 1000 + 1000);
      expect(emailsService.sendEmail).toHaveBeenCalled();
      expect(result).toMatchObject({
        id: ORDER.id,
        status: OrderStatus.PENDING,
        seatLabels: ORDER_MOCK.seatLabels,
      });
    });

    it('rejects duplicate active order', async () => {
      movieRepo.findOne.mockResolvedValue(MOVIE);
      orderRepo.find.mockResolvedValueOnce([
        {
          id: 9,
          status: OrderStatus.PENDING,
          expiresAt: new Date(Date.now() + 60 * 1000),
          paymentId: null,
        },
      ]);

      await expect(service.create(ORDER_MOCK, USER)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(orderRepo.save).not.toHaveBeenCalled();
    });

    it('rejects duplicate order when a successful order exists', async () => {
      movieRepo.findOne.mockResolvedValue(MOVIE);
      orderRepo.find.mockResolvedValueOnce([
        {
          id: 9,
          status: OrderStatus.SUCCESSED,
          expiresAt: null,
          paymentId: null,
        },
      ]);

      await expect(service.create(ORDER_MOCK, USER)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('cancels expired pending order before creating a new one', async () => {
      movieRepo.findOne.mockResolvedValue(MOVIE);
      orderRepo.find
        .mockResolvedValueOnce([
          {
            id: 9,
            status: OrderStatus.PENDING,
            expiresAt: new Date(Date.now() - 60 * 1000),
            paymentId: 'pi_old',
          },
        ])
        .mockResolvedValueOnce([]);
      reservatRepo.find.mockResolvedValueOnce([]);
      orderRepo.update.mockResolvedValue({ affected: 1 });
      orderRepo.create.mockImplementation((data) => ({ ...data }));
      orderRepo.save.mockResolvedValue(ORDER);

      await service.create(ORDER_MOCK, USER);

      expect(orderRepo.update).toHaveBeenCalledWith(expect.any(Object), {
        status: OrderStatus.CANCELED,
      });
      expect(paymentService.cancelPayment).toHaveBeenCalledWith('pi_old');
      expect(orderRepo.save).toHaveBeenCalled();
    });

    it('rejects order for past showtime', async () => {
      movieRepo.findOne.mockResolvedValue({
        ...MOVIE,
        showtime: new Date(Date.now() - 60 * 60 * 1000),
      });
      orderRepo.find.mockResolvedValueOnce([]);

      await expect(service.create(ORDER_MOCK, USER)).rejects.toBeInstanceOf(
        GoneException,
      );
    });

    it('rejects seats that are outside the movie layout', async () => {
      movieRepo.findOne.mockResolvedValue(MOVIE);
      orderRepo.find.mockResolvedValueOnce([]);

      await expect(
        service.create(
          { movieId: ORDER_MOCK.movieId, seatLabels: ['Z1'] },
          USER,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(orderRepo.save).not.toHaveBeenCalled();
    });

    it('rejects already occupied seats', async () => {
      movieRepo.findOne.mockResolvedValue(MOVIE);
      mockSeatLookups([{ id: 1, seatLabels: ['A3'] }], []);

      await expect(service.create(ORDER_MOCK, USER)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(orderRepo.save).not.toHaveBeenCalled();
    });

    it('rejects seats reserved by an existing reservation', async () => {
      movieRepo.findOne.mockResolvedValue(MOVIE);
      mockSeatLookups([], [{ id: 1, seatLabels: ['A4'] }]);

      await expect(service.create(ORDER_MOCK, USER)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('rejects when seats including pending orders are insufficient', async () => {
      movieRepo.findOne.mockResolvedValue({ ...MOVIE, seats: 5, reservs: 4 });
      mockSeatLookups();

      await expect(service.create(ORDER_MOCK, USER)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('expireOverdueOrders', () => {
    it('cancels overdue pending orders and cancels their payments', async () => {
      orderRepo.find.mockResolvedValueOnce([
        { id: 7, status: OrderStatus.PENDING, paymentId: 'pi_7' },
      ]);
      orderRepo.update.mockResolvedValue({ affected: 1 });

      const result = await service.expireOverdueOrders(new Date());

      expect(result).toBe(1);
      expect(orderRepo.update).toHaveBeenCalledWith(expect.any(Object), {
        status: OrderStatus.CANCELED,
      });
      expect(paymentService.cancelPayment).toHaveBeenCalledWith('pi_7');
    });

    it('skips orders that already succeeded', async () => {
      orderRepo.find.mockResolvedValueOnce([
        { id: 7, status: OrderStatus.PENDING, paymentId: 'pi_7' },
      ]);
      orderRepo.update.mockResolvedValue({ affected: 0 });
      orderRepo.findOne.mockResolvedValue({
        id: 7,
        status: OrderStatus.SUCCESSED,
      });

      const result = await service.expireOverdueOrders(new Date());

      expect(result).toBe(0);
      expect(paymentService.cancelPayment).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('returns paginated orders', async () => {
      const qb = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[ORDER], 1]),
      };
      orderRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.findAll(USER, 1, 10);

      expect(qb.leftJoinAndSelect).toHaveBeenCalledWith('ord.movie', 'movie');
      expect(qb.leftJoinAndSelect).toHaveBeenCalledWith(
        'movie.poster',
        'poster',
      );
      expect(mediaService.withPublicMoviePoster).toHaveBeenCalledWith(ORDER);
      expect(result).toMatchObject({
        data: [ORDER],
        total: 1,
        page: 1,
        limit: 10,
      });
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when order is missing', async () => {
      const qb = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };
      orderRepo.createQueryBuilder.mockReturnValue(qb);

      await expect(service.findOne(ORDER.id, USER.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('state transitions', () => {
    it('attaches payment to pending order', async () => {
      orderRepo.update.mockResolvedValue({ affected: 1 });

      await service.attachPayment(ORDER.id, 'pi_123');

      expect(orderRepo.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: ORDER.id }),
        { paymentId: 'pi_123' },
      );
    });

    it('rejects marking succeeded when already paid', async () => {
      orderRepo.update.mockResolvedValue({ affected: 0 });
      orderRepo.findOne.mockResolvedValue({
        id: ORDER.id,
        status: OrderStatus.SUCCESSED,
      });

      await expect(service.markSucceeded(ORDER.id, 4)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('treats repeated markFailed as idempotent', async () => {
      orderRepo.update.mockResolvedValue({ affected: 0 });
      orderRepo.findOne.mockResolvedValue({
        id: ORDER.id,
        status: OrderStatus.FAILED,
      });

      await expect(service.markFailed(ORDER.id)).resolves.toBeUndefined();
    });

    it('rejects marking canceled when already succeeded', async () => {
      orderRepo.update.mockResolvedValue({ affected: 0 });
      orderRepo.findOne.mockResolvedValue({
        id: ORDER.id,
        status: OrderStatus.SUCCESSED,
      });

      await expect(service.markCanceled(ORDER.id)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('cancelForAdmin', () => {
    const paid = {
      ...ORDER,
      status: OrderStatus.SUCCESSED,
      paymentId: 'pi_paid',
      reservatId: 4,
    };

    it.each([OrderStatus.PENDING, OrderStatus.FAILED])(
      'keeps the canceled %s order in history without a payment',
      async (status) => {
        orderRepo.findOne.mockResolvedValue({ ...ORDER, status });

        await service.cancelForAdmin(ORDER.id);

        expect(orderRepo.update).toHaveBeenCalledWith(ORDER.id, {
          status: OrderStatus.CANCELED,
          reservatId: null,
        });
        expect(orderRepo.delete).not.toHaveBeenCalled();
        expect(paymentService.cancelPayment).not.toHaveBeenCalled();
        expect(reservatService.removeInTransaction).not.toHaveBeenCalled();
      },
    );

    it('releases a reservation created while canceling payment', async () => {
      orderRepo.findOne
        .mockResolvedValueOnce({ ...ORDER, paymentId: paid.paymentId })
        .mockResolvedValueOnce(paid);

      await service.cancelForAdmin(ORDER.id);

      expect(paymentService.cancelPayment).toHaveBeenCalledWith(paid.paymentId);
      expect(reservatService.removeInTransaction).toHaveBeenCalledWith(
        manager,
        paid.reservatId,
        USER.id,
      );
      expect(orderRepo.update).toHaveBeenCalledWith(ORDER.id, {
        status: OrderStatus.CANCELED,
        reservatId: null,
      });
    });

    it('keeps the reservation and order intact if the refund fails', async () => {
      orderRepo.findOne.mockResolvedValue(paid);
      paymentService.cancelPayment.mockRejectedValue(
        new Error('refund failed'),
      );

      await expect(service.cancelForAdmin(ORDER.id)).rejects.toThrow(
        'refund failed',
      );
      expect(reservatService.removeInTransaction).not.toHaveBeenCalled();
      expect(orderRepo.update).not.toHaveBeenCalled();
    });

    it('requires a retry if a new payment was attached', async () => {
      orderRepo.findOne
        .mockResolvedValueOnce(ORDER)
        .mockResolvedValueOnce(paid);
      await expect(service.cancelForAdmin(ORDER.id)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(reservatService.removeInTransaction).not.toHaveBeenCalled();
      expect(orderRepo.update).not.toHaveBeenCalled();
    });

    it('does not repeat a refund or seat release on retry', async () => {
      orderRepo.findOne.mockResolvedValue({
        ...paid,
        status: OrderStatus.CANCELED,
        reservatId: null,
      });
      await expect(service.cancelForAdmin(ORDER.id)).resolves.toEqual({
        id: ORDER.id,
        status: OrderStatus.CANCELED,
      });
      expect(paymentService.cancelPayment).not.toHaveBeenCalled();
      expect(reservatService.removeInTransaction).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('removes unpaid pending order without touching payment or reservation', async () => {
      jest.spyOn(service, 'findOne').mockResolvedValue({
        ...ORDER,
        paymentId: null,
        reservatId: null,
      });
      orderRepo.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove(ORDER.id, USER);

      expect(paymentService.cancelPayment).not.toHaveBeenCalled();
      expect(reservatService.remove).not.toHaveBeenCalled();
      expect(orderRepo.delete).toHaveBeenCalledWith({
        id: ORDER.id,
        userId: USER.id,
      });
      expect(result).toEqual({ msg: 'order has been removed' });
    });

    it('cancels payment and removes reservation before deleting paid order', async () => {
      jest.spyOn(service, 'findOne').mockResolvedValue({
        ...ORDER,
        status: OrderStatus.SUCCESSED,
        paymentId: 'pi_123',
        reservatId: 4,
      });
      orderRepo.delete.mockResolvedValue({ affected: 1 });

      await service.remove(ORDER.id, USER);

      expect(paymentService.cancelPayment).toHaveBeenCalledWith('pi_123');
      expect(reservatService.remove).toHaveBeenCalledWith(4, USER.id);
      expect(orderRepo.delete).toHaveBeenCalled();
      expect(
        paymentService.cancelPayment.mock.invocationCallOrder[0],
      ).toBeLessThan(reservatService.remove.mock.invocationCallOrder[0]);
      expect(reservatService.remove.mock.invocationCallOrder[0]).toBeLessThan(
        orderRepo.delete.mock.invocationCallOrder[0],
      );
    });

    it('does not delete order when refund fails', async () => {
      jest.spyOn(service, 'findOne').mockResolvedValue({
        ...ORDER,
        status: OrderStatus.SUCCESSED,
        paymentId: 'pi_123',
        reservatId: 4,
      });
      paymentService.cancelPayment.mockRejectedValue(
        new Error('refund failed'),
      );

      await expect(service.remove(ORDER.id, USER)).rejects.toThrow(
        'refund failed',
      );
      expect(reservatService.remove).not.toHaveBeenCalled();
      expect(orderRepo.delete).not.toHaveBeenCalled();
    });
  });
});
