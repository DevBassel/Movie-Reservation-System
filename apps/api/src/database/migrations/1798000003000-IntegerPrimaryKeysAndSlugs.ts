import { MigrationInterface, QueryRunner } from 'typeorm';

export class IntegerPrimaryKeysAndSlugs1798000003000 implements MigrationInterface {
  name = 'IntegerPrimaryKeysAndSlugs1798000003000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "order"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "reservat"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "movie"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "media"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "category"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user"`);

    await queryRunner.query(
      `CREATE TABLE "category" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "slug" character varying NOT NULL, CONSTRAINT "PK_category_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_category_slug" ON "category" ("slug")`,
    );

    await queryRunner.query(
      `CREATE TABLE "media" ("id" SERIAL NOT NULL, "url" character varying NOT NULL, "cloudId" character varying NOT NULL, "format" character varying NOT NULL, "lowUrl" character varying, "lowCloudId" character varying, CONSTRAINT "PK_media_id" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(
      `CREATE TABLE "movie" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "slug" character varying NOT NULL, "discription" character varying NOT NULL, "showtime" TIMESTAMP NOT NULL, "categoryId" integer NOT NULL, "seats" integer NOT NULL, "price" integer NOT NULL, "reservs" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "posterId" integer, CONSTRAINT "PK_movie_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_movie_slug" ON "movie" ("slug")`,
    );

    await queryRunner.query(
      `CREATE TABLE "user" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "email" character varying NOT NULL, "password" character varying NOT NULL, "role" character varying NOT NULL DEFAULT 'user', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_user_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_e12875dfb3b1d92d7d7c5377e2" ON "user" ("email")`,
    );

    await queryRunner.query(
      `CREATE TABLE "reservat" ("id" SERIAL NOT NULL, "userId" integer NOT NULL, "seats" integer NOT NULL, "movieId" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_reservat_id" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(
      `CREATE TABLE "order" ("id" SERIAL NOT NULL, "userId" integer NOT NULL, "movieId" integer NOT NULL, "status" character varying NOT NULL DEFAULT 'pending', "total" integer NOT NULL, "paymentId" character varying, "seats" integer NOT NULL, "reservatId" integer, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_order_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_order_userId" ON "order" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_order_movieId" ON "order" ("movieId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_order_status" ON "order" ("status")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_order_active_user_movie" ON "order" ("userId", "movieId") WHERE "status" IN ('pending', 'successed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "order" ADD CONSTRAINT "CHK_order_seats_positive" CHECK ("seats" > 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "order" ADD CONSTRAINT "CHK_order_total_non_negative" CHECK ("total" >= 0)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "order"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "reservat"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "movie"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "media"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "category"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user"`);

    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(
      `CREATE TABLE "category" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, CONSTRAINT "PK_9c4e4a89e3674fc9f382d733f03" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "media" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "url" character varying NOT NULL, "cloudId" character varying NOT NULL, "format" character varying NOT NULL, "lowUrl" character varying, "lowCloudId" character varying, CONSTRAINT "PK_f4e0fcac36e050de337b670d8bd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "movie" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying NOT NULL, "discription" character varying NOT NULL, "showtime" TIMESTAMP NOT NULL, "categoryId" uuid NOT NULL, "seats" integer NOT NULL, "price" integer NOT NULL, "reservs" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "posterId" uuid, CONSTRAINT "PK_cb3bb4d61cf764dc035cbedd422" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "email" character varying NOT NULL, "password" character varying NOT NULL, "role" character varying NOT NULL DEFAULT 'user', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_e12875dfb3b1d92d7d7c5377e2" ON "user" ("email")`,
    );
    await queryRunner.query(
      `CREATE TABLE "reservat" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "seats" integer NOT NULL, "movieId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_d5859278b9cfb2a753dd16d877d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "order" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "movieId" uuid NOT NULL, "status" character varying NOT NULL DEFAULT 'pending', "total" integer NOT NULL, "paymentId" character varying, "seats" integer NOT NULL, "reservatId" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_1031171c13130102495201e3e20" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_order_userId" ON "order" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_order_movieId" ON "order" ("movieId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_order_status" ON "order" ("status")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_order_active_user_movie" ON "order" ("userId", "movieId") WHERE "status" IN ('pending', 'successed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "order" ADD CONSTRAINT "CHK_order_seats_positive" CHECK ("seats" > 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "order" ADD CONSTRAINT "CHK_order_total_non_negative" CHECK ("total" >= 0)`,
    );
  }
}
