import {
  BadRequestException,
  ConflictException,
  GoneException,
  NotFoundException,
} from '@nestjs/common';
import { OrderService } from '../order.service';
import { Order } from '../entities/order.entity';
import { Movie } from '../../movies/entities/movie.entity';
import { OrderStatus } from '../enums/order-status.enum';
import { CreateOrderDto } from '../dto/create-order.dto';
import type { JwtPayload } from '../../auth/dto/jwt-payload.dto';

const USER: JwtPayload = {
  id: '6d2fa068-08f4-4c05-9880-6813381e3869',
  name: 'bassel',
  email: 'bassel@gmail.com',
  role: 'user',
};

const ORDER_MOCK: CreateOrderDto = {
  movieId: '62b1b5cf-e549-4765-a57e-2ab05bbdecf0',
  seats: 2,
};

const MOVIE = {
  id: ORDER_MOCK.movieId,
  title: 'Movie',
  discription: 'Description',
  showtime: new Date(Date.now() + 60 * 60 * 1000),
  seats: 10,
  reservs: 2,
  price: 20,
  poster: { url: 'https://example.com/poster.webp' },
} as unknown as Movie;

const ORDER = {
  id: '876a6962-f4ca-4c68-873f-11c33f98b4b5',
  movieId: ORDER_MOCK.movieId,
  userId: USER.id,
  total: 40,
  seats: ORDER_MOCK.seats,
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
  let manager: any;
  let paymentService: any;
  let reservatService: any;
  let emailsService: any;

  beforeEach(async () => {
    orderRepo = {
      existsBy: jest.fn(),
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
    manager = {
      getRepository: jest.fn((entity) =>
        entity === Movie ? movieRepo : orderRepo,
      ),
    };
    orderRepo.manager = {
      transaction: jest.fn(async (cb) => cb(manager)),
    };
    paymentService = { cancelPayment: jest.fn() };
    reservatService = { remove: jest.fn() };
    emailsService = { sendEmail: jest.fn() };

    service = new OrderService(
      orderRepo,
      paymentService,
      reservatService,
      emailsService,
    );
  });

  it('service should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const mockPendingSeats = (seats = '0') => {
      orderRepo.createQueryBuilder.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({ seats }),
      });
    };

    it('locks movie row and creates pending order', async () => {
      movieRepo.findOne.mockResolvedValue(MOVIE);
      orderRepo.existsBy.mockResolvedValue(false);
      mockPendingSeats('0');
      orderRepo.create.mockImplementation((data) => ({ ...data }));
      orderRepo.save.mockResolvedValue(ORDER);

      const result = await service.create(ORDER_MOCK, USER);

      expect(movieRepo.findOne).toHaveBeenCalledWith({
        where: { id: ORDER_MOCK.movieId },
        relations: ['poster'],
        lock: { mode: 'pessimistic_write', tables: ['movie'] },
      });
      expect(orderRepo.existsBy).toHaveBeenCalled();
      expect(orderRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          movieId: ORDER_MOCK.movieId,
          userId: USER.id,
          seats: ORDER_MOCK.seats,
          total: MOVIE.price * ORDER_MOCK.seats,
          status: OrderStatus.PENDING,
        }),
      );
      expect(emailsService.sendEmail).toHaveBeenCalled();
      expect(result).toMatchObject({
        id: ORDER.id,
        status: OrderStatus.PENDING,
      });
    });

    it('rejects duplicate active order', async () => {
      movieRepo.findOne.mockResolvedValue(MOVIE);
      orderRepo.existsBy.mockResolvedValue(true);

      await expect(service.create(ORDER_MOCK, USER)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(orderRepo.save).not.toHaveBeenCalled();
    });

    it('rejects order for past showtime', async () => {
      movieRepo.findOne.mockResolvedValue({
        ...MOVIE,
        showtime: new Date(Date.now() - 60 * 60 * 1000),
      });
      orderRepo.existsBy.mockResolvedValue(false);

      await expect(service.create(ORDER_MOCK, USER)).rejects.toBeInstanceOf(
        GoneException,
      );
    });

    it('rejects when seats including pending orders are insufficient', async () => {
      movieRepo.findOne.mockResolvedValue({ ...MOVIE, seats: 5, reservs: 2 });
      orderRepo.existsBy.mockResolvedValue(false);
      mockPendingSeats('2');

      await expect(service.create(ORDER_MOCK, USER)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    it('returns paginated orders', async () => {
      const qb = {
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[ORDER], 1]),
      };
      orderRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.findAll(USER, 1, 10);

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

      await expect(
        service.markSucceeded(ORDER.id, 'reservat-id'),
      ).rejects.toBeInstanceOf(ConflictException);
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
        reservatId: 'reservat-id',
      });
      orderRepo.delete.mockResolvedValue({ affected: 1 });

      await service.remove(ORDER.id, USER);

      expect(paymentService.cancelPayment).toHaveBeenCalledWith('pi_123');
      expect(reservatService.remove).toHaveBeenCalledWith(
        'reservat-id',
        USER.id,
      );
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
        reservatId: 'reservat-id',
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
