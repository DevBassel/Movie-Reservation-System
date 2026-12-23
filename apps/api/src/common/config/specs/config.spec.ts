import { ConfigEnv } from '../config';

describe('ConfigEnv', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = {
      ...originalEnv,
      NODE_ENV: 'dev',
      PORT: '4000',
      HOST: '0.0.0.0',
      JWT_KEY: 'test-jwt-key-with-enough-length-123456',
      DB_NAME: 'movie_reservation',
      DB_HOST: 'db.local',
      DB_PORT: '5433',
      DB_USERNAME: 'postgres',
      DB_PASSWORD: 'secret',
      STRIPE_SK: 'sk_test_123',
      STRIPE_PK: 'pk_test_123',
      STRIPE_WEBHOOK_SK: 'whsec_123',
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: '587',
      SMTP_SECURE: 'false',
      SMTP_USER: 'dev@example.com',
      SMTP_PASSWORD: 'app-password',
      R2_ACCOUNT_ID: 'test-account-id',
      R2_ACCESS_KEY_ID: 'test-access-key-id',
      R2_SECRET_ACCESS_KEY: 'test-secret-access-key',
      R2_BUCKET: 'movie-reservation',
      R2_PUBLIC_URL: 'https://pub-test.r2.dev',
      ADMIN_NAME: 'Admin',
      ADMIN_EMAIL: 'admin@example.com',
      ADMIN_PASSWORD: 'admin-password',
    };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('groups flat env vars into typed config objects', () => {
    const config = ConfigEnv();

    expect(config.app).toEqual({
      env: 'dev',
      port: 4000,
      host: '0.0.0.0',
    });
    expect(config.db).toEqual({
      name: 'movie_reservation',
      host: 'db.local',
      port: 5433,
      username: 'postgres',
      password: 'secret',
    });
    expect(config.jwt).toEqual({
      secret: 'test-jwt-key-with-enough-length-123456',
      expiresIn: '30d',
    });
    expect(config.stripe).toEqual({
      secretKey: 'sk_test_123',
      publishableKey: 'pk_test_123',
      webhookSecret: 'whsec_123',
    });
    expect(config.email).toEqual({
      host: 'smtp.example.com',
      port: 587,
      secure: false,
      user: 'dev@example.com',
      password: 'app-password',
    });
    expect(config.r2).toEqual({
      accountId: 'test-account-id',
      accessKeyId: 'test-access-key-id',
      secretAccessKey: 'test-secret-access-key',
      bucket: 'movie-reservation',
      publicUrl: 'https://pub-test.r2.dev',
    });
    expect(config.admin).toEqual({
      name: 'Admin',
      email: 'admin@example.com',
      password: 'admin-password',
    });
  });

  it('applies defaults for optional values', () => {
    delete process.env.PORT;
    delete process.env.HOST;
    delete process.env.JWT_EXPIRES_IN;

    const config = ConfigEnv();

    expect(config.app.port).toBe(3000);
    expect(config.app.host).toBe('localhost');
    expect(config.jwt.expiresIn).toBe('30d');
  });
});
