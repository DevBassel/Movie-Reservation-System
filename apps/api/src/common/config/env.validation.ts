import 'reflect-metadata';
import { plainToInstance, Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  validateSync,
} from 'class-validator';

export class EnvironmentVariables {
  // App
  @IsIn(['test', 'dev', 'prod'])
  NODE_ENV: 'test' | 'dev' | 'prod';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT?: number;

  @IsOptional()
  @IsString()
  HOST?: string;

  @IsString()
  @IsNotEmpty()
  JWT_KEY: string;

  @IsOptional()
  @IsString()
  JWT_EXPIRES_IN?: string;

  // Database
  @IsString()
  @IsNotEmpty()
  DB_NAME: string;

  @IsString()
  @IsNotEmpty()
  DB_HOST: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  DB_PORT: number;

  @IsString()
  @IsNotEmpty()
  DB_USERNAME: string;

  @IsString()
  @IsNotEmpty()
  DB_PASSWORD: string;

  // Stripe
  @IsString()
  @IsNotEmpty()
  STRIPE_SK: string;

  @IsString()
  @IsNotEmpty()
  STRIPE_PK: string;

  @IsString()
  @IsNotEmpty()
  STRIPE_WEBHOOK_SK: string;

  // Email
  @IsString()
  @IsNotEmpty()
  SMTP_HOST: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  SMTP_PORT: number;

  @IsOptional()
  @IsIn(['true', 'false'])
  SMTP_SECURE?: 'true' | 'false';

  @IsOptional()
  @IsEmail()
  SMTP_USER?: string;

  @IsOptional()
  @IsString()
  SMTP_PASSWORD?: string;

  // Cloudflare R2
  @IsString()
  @IsNotEmpty()
  R2_ACCOUNT_ID: string;

  @IsString()
  @IsNotEmpty()
  R2_ACCESS_KEY_ID: string;

  @IsString()
  @IsNotEmpty()
  R2_SECRET_ACCESS_KEY: string;

  @IsString()
  @IsNotEmpty()
  R2_BUCKET: string;

  @IsUrl({ require_protocol: true, require_tld: false })
  R2_PUBLIC_URL: string;

  // Admin seed
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  ADMIN_NAME?: string;

  @IsOptional()
  @IsEmail()
  ADMIN_EMAIL?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  ADMIN_PASSWORD?: string;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
    whitelist: false,
  });

  if (errors.length > 0) {
    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );
    throw new Error(
      `Environment validation failed:\n${messages.map((m) => `- ${m}`).join('\n')}`,
    );
  }

  return validatedConfig;
}
