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
    host: process.env.SMTP_HOST!,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASSWORD,
  },
  r2: {
    accountId: process.env.R2_ACCOUNT_ID!,
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    bucket: process.env.R2_BUCKET!,
    publicUrl: process.env.R2_PUBLIC_URL!,
  },
  admin: {
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  },
});
