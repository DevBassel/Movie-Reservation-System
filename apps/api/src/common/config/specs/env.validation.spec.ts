import { validateEnv } from '../env.validation';

const baseEnv = (): Record<string, unknown> => ({
  NODE_ENV: 'dev',
  PORT: '3000',
  HOST: 'localhost',
  JWT_KEY: 'test-jwt-key-with-enough-length-123456',
  DB_NAME: 'movie_reservation',
  DB_HOST: 'localhost',
  DB_PORT: '5432',
  DB_USERNAME: 'postgres',
  DB_PASSWORD: 'postgres',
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
});

describe('validateEnv', () => {
  it('returns transformed values for a valid env', () => {
    const env = validateEnv(baseEnv());

    expect(env.NODE_ENV).toBe('dev');
    expect(env.PORT).toBe(3000);
    expect(env.DB_PORT).toBe(5432);
    expect(env.SMTP_PORT).toBe(587);
    expect(env.SMTP_USER).toBe('dev@example.com');
  });

  it('allows optional PORT and HOST', () => {
    const config = baseEnv();
    delete config.PORT;
    delete config.HOST;

    const env = validateEnv(config);

    expect(env.PORT).toBeUndefined();
    expect(env.HOST).toBeUndefined();
  });

  it('throws when required values are missing', () => {
    const config = baseEnv();
    delete config.JWT_KEY;
    delete config.DB_NAME;

    expect(() => validateEnv(config)).toThrow(/Environment validation failed/);
    expect(() => validateEnv(config)).toThrow(/JWT_KEY/);
    expect(() => validateEnv(config)).toThrow(/DB_NAME/);
  });

  it('throws on invalid enum, port, email and URL values', () => {
    const config = {
      ...baseEnv(),
      NODE_ENV: 'staging',
      PORT: 'not-a-port',
      DB_PORT: '70000',
      SMTP_PORT: 'not-a-port',
      SMTP_SECURE: 'maybe',
      SMTP_USER: 'not-an-email',
      R2_PUBLIC_URL: 'not-a-url',
    };

    expect(() => validateEnv(config)).toThrow(/NODE_ENV/);
    expect(() => validateEnv(config)).toThrow(/PORT/);
    expect(() => validateEnv(config)).toThrow(/DB_PORT/);
    expect(() => validateEnv(config)).toThrow(/SMTP_PORT/);
    expect(() => validateEnv(config)).toThrow(/SMTP_SECURE/);
    expect(() => validateEnv(config)).toThrow(/SMTP_USER/);
    expect(() => validateEnv(config)).toThrow(/R2_PUBLIC_URL/);
  });
});
