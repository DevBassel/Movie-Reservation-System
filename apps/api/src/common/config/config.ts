import { IENV, NodeEnv } from './env.interface';

export const ConfigEnv = (): IENV => ({
  app: {
    env: (process.env.NODE_ENV || 'dev') as NodeEnv,
    port: Number(process.env.PORT) || 3000,
    host: process.env.HOST || 'localhost',
  },
  db: {
    name: process.env.DB_NAME!,
    host: process.env.DB_HOST!,
    port: Number(process.env.DB_PORT),
    username: process.env.DB_USERNAME!,
    password: process.env.DB_PASSWORD!,
  },
  jwt: {
    secret: process.env.JWT_KEY!,
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  },
  stripe: {
    secretKey: process.env.STRIPE_SK!,
    publishableKey: process.env.STRIPE_PK!,
    webhookSecret: process.env.STRIPE_WEBHOOK_SK!,
  },
  email: {
    user: process.env.EMAIL_USER!,
    secret: process.env.EMAIL_SK!,
  },
  r2: {
    accountId: process.env.R2_ACCOUNT_ID!,
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    bucket: process.env.R2_BUCKET!,
    publicUrl: process.env.R2_PUBLIC_URL!,
  },
});
