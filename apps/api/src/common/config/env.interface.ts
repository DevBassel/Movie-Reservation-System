export type NodeEnv = 'test' | 'dev' | 'prod';

export interface IAPP {
  env: NodeEnv;
  port: number;
  host: string;
}

export interface IDB {
  name: string;
  host: string;
  port: number;
  username: string;
  password: string;
}

export interface IJWT {
  secret: string;
  expiresIn: string;
}

export interface IStripe {
  secretKey: string;
  publishableKey: string;
  webhookSecret: string;
}

export interface IEmail {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  password?: string;
}

export interface IR2 {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
}

export interface IAdmin {
  name?: string;
  email?: string;
  password?: string;
}

export interface IENV {
  app: IAPP;
  db: IDB;
  jwt: IJWT;
  stripe: IStripe;
  email: IEmail;
  r2: IR2;
  admin: IAdmin;
}
