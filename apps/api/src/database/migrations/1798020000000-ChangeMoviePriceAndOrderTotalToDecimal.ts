import { MigrationInterface, QueryRunner } from 'typeorm';

export class ChangeMoviePriceAndOrderTotalToDecimal1798020000000
  implements MigrationInterface
{
  name = 'ChangeMoviePriceAndOrderTotalToDecimal1798020000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "movie" ALTER COLUMN "price" TYPE numeric(10,2) USING "price"::numeric(10,2)`,
    );
    await queryRunner.query(
      `ALTER TABLE "order" ALTER COLUMN "total" TYPE numeric(10,2) USING "total"::numeric(10,2)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "order" ALTER COLUMN "total" TYPE integer USING ROUND("total")::integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "movie" ALTER COLUMN "price" TYPE integer USING ROUND("price")::integer`,
    );
  }
}
