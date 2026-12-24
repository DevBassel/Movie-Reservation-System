import { Test, TestingModule } from '@nestjs/testing';
import { ReservatController } from '../reservat.controller';
import { ReservatService } from '../reservat.service';
import type { JwtPayload } from '../../auth/dto/jwt-payload.dto';

const USER: JwtPayload = {
  id: 1,
  name: 'bassel',
  email: 'bassel@gmail.com',
  role: 'user',
};

describe('ReservatController', () => {
  let controller: ReservatController;
  let reservatService: any;

  beforeEach(async () => {
    reservatService = {
      findAll: jest.fn(),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReservatController],
      providers: [{ provide: ReservatService, useValue: reservatService }],
    }).compile();

    controller = module.get<ReservatController>(ReservatController);
  });

  it('reservat controller should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('find all reservat of user endpoint should be defined', () => {
    expect(controller.findAll).toBeDefined();
  });

  it('findAll delegates pagination to service', () => {
    controller.findAll(USER, 2, 15);
    expect(reservatService.findAll).toHaveBeenCalledWith(USER, 2, 15);
  });

  it('find  reservat of user endpoint should be defined', () => {
    expect(controller.findOne).toBeDefined();
  });

  it('findOne delegates to service', () => {
    controller.findOne(3, USER);
    expect(reservatService.findOne).toHaveBeenCalledWith(3, USER);
  });
});
