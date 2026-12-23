import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMediaLowQualityVariant1798000002000 implements MigrationInterface {
  name = 'AddMediaLowQualityVariant1798000002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "media" ADD "lowUrl" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" ADD "lowCloudId" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "media" DROP COLUMN "lowCloudId"`);
    await queryRunner.query(`ALTER TABLE "media" DROP COLUMN "lowUrl"`);
  }
}
