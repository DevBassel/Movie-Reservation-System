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
      controllers: [TestController],
      providers: [
        JwtAuth,
        {
          provide: UsersService,
          useValue: { findOne: jest.fn().mockResolvedValue(user) },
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
