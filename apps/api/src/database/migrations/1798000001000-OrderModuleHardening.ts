import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrderModuleHardening1798000001000 implements MigrationInterface {
  name = 'OrderModuleHardening1798000001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "order" ADD "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`,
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
    await queryRunner.query(
      `ALTER TABLE "order" DROP CONSTRAINT "CHK_order_total_non_negative"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order" DROP CONSTRAINT "CHK_order_seats_positive"`,
    );
    await queryRunner.query(`DROP INDEX "public"."UQ_order_active_user_movie"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_order_status"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_order_movieId"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_order_userId"`);
    await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "updatedAt"`);
  }
}
