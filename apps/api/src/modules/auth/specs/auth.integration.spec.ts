import { Controller, Get, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NodeAdapter } from '@nestjs/platform-node';
import {
  AuthenticationModule,
  CurrentUser,
  Public,
  TokenService,
} from '@nestjs/authentication';
import request from 'supertest';
import { JwtAuth } from '../providers/jwt-auth.provider';
import { OrderController } from '../../order/order.controller';
import { OrderService } from '../../order/order.service';
import { ReservatController } from '../../reservat/reservat.controller';
import { ReservatService } from '../../reservat/reservat.service';
import { UsersService } from '../../users/users.service';
import type { JwtPayload } from '../dto/jwt-payload.dto';

@Controller()
class TestController {
  @Public()
  @Get('public')
  publicRoute() {
    return { ok: true };
  }

  @Get('me')
  me(@CurrentUser() user: JwtPayload) {
    return user;
  }
}

describe('auth runtime', () => {
  let app: INestApplication;
  const user = {
    id: 1,
    name: 'Test',
    email: 'test@example.com',
    role: 'user',
  };
  const admin = { ...user, id: 2, role: 'admin' };
  const findAllForAdmin = jest.fn().mockResolvedValue({ data: [], total: 0 });
  const listReservations = jest.fn().mockResolvedValue({ data: [], total: 0 });
  const cancelForAdmin = jest.fn((id: number) => ({ id, status: 'canceled' }));

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          accessToken: {
            key: 'test-secret-that-is-at-least-32-bytes',
            ttl: '1h',
          },
          refreshToken: false,
        }),
      ],
      controllers: [TestController, OrderController, ReservatController],
      providers: [
        JwtAuth,
        {
          provide: OrderService,
          useValue: { findAllForAdmin, cancelForAdmin },
        },
        {
          provide: ReservatService,
          useValue: { findAllForAdmin: listReservations },
        },
        {
          provide: UsersService,
          useValue: {
            findOne: ({ id }: { id: number }) =>
              id === admin.id ? admin : user,
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication(new NodeAdapter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('allows public routes', async () => {
    await request(app.getHttpServer()).get('/public').expect(200);
  });

  it('rejects missing credentials', async () => {
    await request(app.getHttpServer()).get('/me').expect(401);
  });

  it('restricts the all-customer order list to current admins', async () => {
    findAllForAdmin.mockClear();
    const token = await app
      .get(TokenService)
      .issue(String(user.id), { claims: user, method: 'password' });

    await request(app.getHttpServer()).get('/order/admin').expect(401);
    await request(app.getHttpServer())
      .get('/order/admin')
      .set('Authorization', `Bearer ${token.accessToken}`)
      .expect(403);
    expect(findAllForAdmin).not.toHaveBeenCalled();
  });

  it('validates admin order filters and accepts the stored paid status', async () => {
    const token = await app
      .get(TokenService)
      .issue(String(admin.id), { claims: admin, method: 'password' });
    const authorization = `Bearer ${token.accessToken}`;

    await request(app.getHttpServer())
      .get('/order/admin?status=paid')
      .set('Authorization', authorization)
      .expect(400);
    await request(app.getHttpServer())
      .get('/order/admin')
      .set('Authorization', authorization)
      .expect(200);
    expect(findAllForAdmin).toHaveBeenCalledWith(1, 10, undefined);
    await request(app.getHttpServer())
      .get('/order/admin?page=2&status=successed')
      .set('Authorization', authorization)
      .expect(200);
    expect(findAllForAdmin).toHaveBeenCalledWith(2, 10, 'successed');
  });

  it('restricts paginated all-customer reservations to admins', async () => {
    const path = '/reservat/admin';
    const tokens = app.get(TokenService);
    const customerToken = await tokens.issue(String(user.id), {
      claims: user,
      method: 'password',
    });
    const adminToken = await tokens.issue(String(admin.id), {
      claims: admin,
      method: 'password',
    });

    await request(app.getHttpServer()).get(path).expect(401);
    await request(app.getHttpServer())
      .get(path)
      .set('Authorization', `Bearer ${customerToken.accessToken}`)
      .expect(403);
    expect(listReservations).not.toHaveBeenCalled();
    await request(app.getHttpServer())
      .get(`${path}?page=2&limit=15`)
      .set('Authorization', `Bearer ${adminToken.accessToken}`)
      .expect(200, { data: [], total: 0 });
    expect(listReservations).toHaveBeenCalledWith(2, 15);
  });

  it('allows only admins to cancel another customer’s order', async () => {
    const path = '/order/admin/42/cancel';
    const tokens = app.get(TokenService);
    const customerToken = await tokens.issue(String(user.id), {
      claims: user,
      method: 'password',
    });
    const adminToken = await tokens.issue(String(admin.id), {
      claims: admin,
      method: 'password',
    });

    await request(app.getHttpServer()).patch(path).expect(401);
    await request(app.getHttpServer())
      .patch(path)
      .set('Authorization', `Bearer ${customerToken.accessToken}`)
      .expect(403);
    expect(cancelForAdmin).not.toHaveBeenCalled();
    await request(app.getHttpServer())
      .patch(path)
      .set('Authorization', `Bearer ${adminToken.accessToken}`)
      .expect(200, { id: 42, status: 'canceled' });
  });

  it('accepts tokens issued by TokenService', async () => {
    const token = await app
      .get(TokenService)
      .issue(String(user.id), { claims: user, method: 'password' });

    await request(app.getHttpServer())
      .get('/me')
      .set('Authorization', `Bearer ${token.accessToken}`)
      .expect(200)
      .expect(user);
  });
});
