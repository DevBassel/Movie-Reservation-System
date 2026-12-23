export {};

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      // APP
      PORT?: string;
      JWT_KEY: string;
      NODE_ENV: 'test' | 'dev' | 'prod';
      HOST?: string;
      JWT_EXPIRES_IN?: string;
      // DB
      DB_NAME: string;
      DB_HOST: string;
      DB_PORT: string;
      DB_USERNAME: string;
      DB_PASSWORD: string;
      // payment
      STRIPE_SK: string;
      STRIPE_PK: string;
      STRIPE_WEBHOOK_SK: string;
      // email smtp
      SMTP_HOST: string;
      SMTP_PORT: string;
      SMTP_SECURE?: 'true' | 'false';
      SMTP_USER?: string;
      SMTP_PASSWORD?: string;
      // cloudflare r2
      R2_ACCOUNT_ID: string;
      R2_ACCESS_KEY_ID: string;
      R2_SECRET_ACCESS_KEY: string;
      R2_BUCKET: string;
      R2_PUBLIC_URL: string;
      // admin seed
      ADMIN_NAME?: string;
      ADMIN_EMAIL?: string;
      ADMIN_PASSWORD?: string;
    }
  }
}
