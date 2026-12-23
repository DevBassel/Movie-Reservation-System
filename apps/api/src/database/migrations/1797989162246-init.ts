import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1797989162246 implements MigrationInterface {
    name = 'Init1797989162246'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "category" ADD "slug" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "media" ADD "lowUrl" character varying`);
        await queryRunner.query(`ALTER TABLE "media" ADD "lowCloudId" character varying`);
        await queryRunner.query(`ALTER TABLE "movie" ADD "slug" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order" ADD "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "category" DROP CONSTRAINT "PK_9c4e4a89e3674fc9f382d733f03"`);
        await queryRunner.query(`ALTER TABLE "category" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "category" ADD "id" SERIAL NOT NULL`);
        await queryRunner.query(`ALTER TABLE "category" ADD CONSTRAINT "PK_9c4e4a89e3674fc9f382d733f03" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "media" DROP CONSTRAINT "PK_f4e0fcac36e050de337b670d8bd"`);
        await queryRunner.query(`ALTER TABLE "media" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "media" ADD "id" SERIAL NOT NULL`);
        await queryRunner.query(`ALTER TABLE "media" ADD CONSTRAINT "PK_f4e0fcac36e050de337b670d8bd" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "movie" DROP CONSTRAINT "PK_cb3bb4d61cf764dc035cbedd422"`);
        await queryRunner.query(`ALTER TABLE "movie" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "movie" ADD "id" SERIAL NOT NULL`);
        await queryRunner.query(`ALTER TABLE "movie" ADD CONSTRAINT "PK_cb3bb4d61cf764dc035cbedd422" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "movie" DROP COLUMN "categoryId"`);
        await queryRunner.query(`ALTER TABLE "movie" ADD "categoryId" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "movie" DROP COLUMN "posterId"`);
        await queryRunner.query(`ALTER TABLE "movie" ADD "posterId" integer`);
        await queryRunner.query(`ALTER TABLE "user" DROP CONSTRAINT "PK_cace4a159ff9f2512dd42373760"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "user" ADD "id" SERIAL NOT NULL`);
        await queryRunner.query(`ALTER TABLE "user" ADD CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "reservat" DROP CONSTRAINT "PK_d5859278b9cfb2a753dd16d877d"`);
        await queryRunner.query(`ALTER TABLE "reservat" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "reservat" ADD "id" SERIAL NOT NULL`);
        await queryRunner.query(`ALTER TABLE "reservat" ADD CONSTRAINT "PK_d5859278b9cfb2a753dd16d877d" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "reservat" DROP COLUMN "userId"`);
        await queryRunner.query(`ALTER TABLE "reservat" ADD "userId" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "reservat" DROP COLUMN "movieId"`);
        await queryRunner.query(`ALTER TABLE "reservat" ADD "movieId" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order" DROP CONSTRAINT "PK_1031171c13130102495201e3e20"`);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "order" ADD "id" SERIAL NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order" ADD CONSTRAINT "PK_1031171c13130102495201e3e20" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "userId"`);
        await queryRunner.query(`ALTER TABLE "order" ADD "userId" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "movieId"`);
        await queryRunner.query(`ALTER TABLE "order" ADD "movieId" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "reservatId"`);
        await queryRunner.query(`ALTER TABLE "order" ADD "reservatId" integer`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_category_slug" ON "category" ("slug") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_movie_slug" ON "movie" ("slug") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_order_active_user_movie" ON "order" ("userId", "movieId") WHERE "status" IN ('pending', 'successed')`);
        await queryRunner.query(`CREATE INDEX "IDX_order_status" ON "order" ("status") `);
        await queryRunner.query(`CREATE INDEX "IDX_order_movieId" ON "order" ("movieId") `);
        await queryRunner.query(`CREATE INDEX "IDX_order_userId" ON "order" ("userId") `);
        await queryRunner.query(`ALTER TABLE "order" ADD CONSTRAINT "CHK_order_total_non_negative" CHECK ("total" >= 0)`);
        await queryRunner.query(`ALTER TABLE "order" ADD CONSTRAINT "CHK_order_seats_positive" CHECK ("seats" > 0)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order" DROP CONSTRAINT "CHK_order_seats_positive"`);
        await queryRunner.query(`ALTER TABLE "order" DROP CONSTRAINT "CHK_order_total_non_negative"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_order_userId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_order_movieId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_order_status"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_order_active_user_movie"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_movie_slug"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_category_slug"`);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "reservatId"`);
        await queryRunner.query(`ALTER TABLE "order" ADD "reservatId" uuid`);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "movieId"`);
        await queryRunner.query(`ALTER TABLE "order" ADD "movieId" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "userId"`);
        await queryRunner.query(`ALTER TABLE "order" ADD "userId" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order" DROP CONSTRAINT "PK_1031171c13130102495201e3e20"`);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "order" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "order" ADD CONSTRAINT "PK_1031171c13130102495201e3e20" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "reservat" DROP COLUMN "movieId"`);
        await queryRunner.query(`ALTER TABLE "reservat" ADD "movieId" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "reservat" DROP COLUMN "userId"`);
        await queryRunner.query(`ALTER TABLE "reservat" ADD "userId" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "reservat" DROP CONSTRAINT "PK_d5859278b9cfb2a753dd16d877d"`);
        await queryRunner.query(`ALTER TABLE "reservat" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "reservat" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "reservat" ADD CONSTRAINT "PK_d5859278b9cfb2a753dd16d877d" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "user" DROP CONSTRAINT "PK_cace4a159ff9f2512dd42373760"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "user" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "user" ADD CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "movie" DROP COLUMN "posterId"`);
        await queryRunner.query(`ALTER TABLE "movie" ADD "posterId" uuid`);
        await queryRunner.query(`ALTER TABLE "movie" DROP COLUMN "categoryId"`);
        await queryRunner.query(`ALTER TABLE "movie" ADD "categoryId" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "movie" DROP CONSTRAINT "PK_cb3bb4d61cf764dc035cbedd422"`);
        await queryRunner.query(`ALTER TABLE "movie" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "movie" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "movie" ADD CONSTRAINT "PK_cb3bb4d61cf764dc035cbedd422" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "media" DROP CONSTRAINT "PK_f4e0fcac36e050de337b670d8bd"`);
        await queryRunner.query(`ALTER TABLE "media" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "media" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "media" ADD CONSTRAINT "PK_f4e0fcac36e050de337b670d8bd" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "category" DROP CONSTRAINT "PK_9c4e4a89e3674fc9f382d733f03"`);
        await queryRunner.query(`ALTER TABLE "category" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "category" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "category" ADD CONSTRAINT "PK_9c4e4a89e3674fc9f382d733f03" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "updatedAt"`);
        await queryRunner.query(`ALTER TABLE "movie" DROP COLUMN "slug"`);
        await queryRunner.query(`ALTER TABLE "media" DROP COLUMN "lowCloudId"`);
        await queryRunner.query(`ALTER TABLE "media" DROP COLUMN "lowUrl"`);
        await queryRunner.query(`ALTER TABLE "category" DROP COLUMN "slug"`);
    }

}
