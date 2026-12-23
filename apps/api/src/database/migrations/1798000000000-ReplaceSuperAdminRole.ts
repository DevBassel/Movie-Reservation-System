import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReplaceSuperAdminRole1798000000000 implements MigrationInterface {
  name = 'ReplaceSuperAdminRole1798000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "user" SET "role" = 'admin' WHERE "role" = 'super-admin'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // The original super-admin role cannot be distinguished from admin after migration.
  }
}
