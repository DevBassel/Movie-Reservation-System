import { Test, TestingModule } from '@nestjs/testing';
import { OrderController } from '../order.controller';
import { OrderService } from '../order.service';
import type { JwtPayload } from '../../auth/dto/jwt-payload.dto';

const USER: JwtPayload = {
  id: 1,
  name: 'bassel',
  email: 'bassel@gmail.com',
  role: 'user',
};

describe('OrderController', () => {
  let controller: OrderController;
  let orderService: any;

  beforeEach(async () => {
    orderService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [{ provide: OrderService, useValue: orderService }],
    }).compile();

    controller = module.get<OrderController>(OrderController);
  });

  it('controller should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('create delegates to service', () => {
    const dto = { movieId: 2, seatLabels: ['A1', 'A2'] };
    controller.create(dto, USER);
    expect(orderService.create).toHaveBeenCalledWith(dto, USER);
  });

  it('findAll delegates pagination to service', () => {
    controller.findAll(USER, 2, 15);
    expect(orderService.findAll).toHaveBeenCalledWith(USER, 2, 15);
  });

  it('findOne delegates to service', () => {
    controller.findOne(3, USER);
    expect(orderService.findOne).toHaveBeenCalledWith(3, USER.id);
  });

  it('remove delegates to service', () => {
    controller.remove(3, USER);
    expect(orderService.remove).toHaveBeenCalledWith(3, USER);
  });
});
