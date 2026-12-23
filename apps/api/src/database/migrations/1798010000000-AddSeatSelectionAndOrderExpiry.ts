import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSeatSelectionAndOrderExpiry1798010000000 implements MigrationInterface {
  name = 'AddSeatSelectionAndOrderExpiry1798010000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "movie" ADD "rows" integer`);
    await queryRunner.query(`ALTER TABLE "movie" ADD "seatsPerRow" integer`);
    await queryRunner.query(
      `UPDATE "movie" SET "seatsPerRow" = 10, "rows" = GREATEST(1, CEIL("seats"::numeric / 10))`,
    );
    await queryRunner.query(
      `UPDATE "movie" SET "seats" = "rows" * "seatsPerRow"`,
    );
    await queryRunner.query(
      `ALTER TABLE "movie" ALTER COLUMN "rows" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "movie" ALTER COLUMN "seatsPerRow" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "movie" ADD CONSTRAINT "CHK_movie_rows_positive" CHECK ("rows" > 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "movie" ADD CONSTRAINT "CHK_movie_seatsPerRow_positive" CHECK ("seatsPerRow" > 0)`,
    );

    await queryRunner.query(
      `ALTER TABLE "order" ADD "seatLabels" text array NOT NULL DEFAULT '{}'`,
    );
    await queryRunner.query(`ALTER TABLE "order" ADD "expiresAt" TIMESTAMP`);
    await queryRunner.query(
      `ALTER TABLE "reservat" ADD "seatLabels" text array NOT NULL DEFAULT '{}'`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_order_status_expiresAt" ON "order" ("status", "expiresAt")`,
    );
    await queryRunner.query(
      `UPDATE "order" SET "expiresAt" = "createdAt" + interval '10 minutes' WHERE "expiresAt" IS NULL`,
    );

    await queryRunner.query(`
      DO $$
      DECLARE
        movie_row RECORD;
        booking RECORD;
        labels text[];
        seat_index integer;
        capacity integer;
        seat_number integer;
        row_number integer;
        row_text text;
      BEGIN
        FOR movie_row IN
          SELECT "id", "rows", "seatsPerRow"
          FROM "movie"
          ORDER BY "id"
        LOOP
          capacity := movie_row."rows" * movie_row."seatsPerRow";
          seat_index := 0;

          FOR booking IN
            SELECT "id", "seats"
            FROM "reservat"
            WHERE "movieId" = movie_row."id"
            ORDER BY "createdAt", "id"
          LOOP
            labels := '{}';
            FOR seat_number IN
              SELECT generate_series(
                seat_index,
                LEAST(seat_index + booking."seats", capacity) - 1
              )
            LOOP
              row_number := (seat_number / movie_row."seatsPerRow") + 1;
              IF row_number <= 26 THEN
                row_text := chr(64 + row_number);
              ELSE
                row_text := chr(64 + ((row_number - 1) / 26)) || chr(65 + ((row_number - 1) % 26));
              END IF;
              labels := array_append(
                labels,
                row_text || ((seat_number % movie_row."seatsPerRow") + 1)::text
              );
            END LOOP;

            UPDATE "reservat" SET "seatLabels" = labels WHERE "id" = booking."id";
            seat_index := seat_index + booking."seats";
          END LOOP;

          FOR booking IN
            SELECT "id", "seats", "reservatId"
            FROM "order"
            WHERE "movieId" = movie_row."id"
            ORDER BY "createdAt", "id"
          LOOP
            labels := NULL;

            IF booking."reservatId" IS NOT NULL THEN
              SELECT "seatLabels" INTO labels
              FROM "reservat"
              WHERE "id" = booking."reservatId";

              IF labels IS NOT NULL AND cardinality(labels) = 0 THEN
                labels := NULL;
              END IF;
            END IF;

            IF labels IS NULL THEN
              labels := '{}';
              FOR seat_number IN
                SELECT generate_series(
                  seat_index,
                  LEAST(seat_index + booking."seats", capacity) - 1
                )
              LOOP
                row_number := (seat_number / movie_row."seatsPerRow") + 1;
                IF row_number <= 26 THEN
                  row_text := chr(64 + row_number);
                ELSE
                  row_text := chr(64 + ((row_number - 1) / 26)) || chr(65 + ((row_number - 1) % 26));
                END IF;
                labels := array_append(
                  labels,
                  row_text || ((seat_number % movie_row."seatsPerRow") + 1)::text
                );
              END LOOP;
              seat_index := seat_index + booking."seats";
            END IF;

            UPDATE "order" SET "seatLabels" = labels WHERE "id" = booking."id";
          END LOOP;
        END LOOP;
      END
      $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_order_status_expiresAt"`);
    await queryRunner.query(`ALTER TABLE "reservat" DROP COLUMN "seatLabels"`);
    await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "expiresAt"`);
    await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "seatLabels"`);
    await queryRunner.query(
      `ALTER TABLE "movie" DROP CONSTRAINT "CHK_movie_seatsPerRow_positive"`,
    );
    await queryRunner.query(
      `ALTER TABLE "movie" DROP CONSTRAINT "CHK_movie_rows_positive"`,
    );
    await queryRunner.query(`ALTER TABLE "movie" DROP COLUMN "seatsPerRow"`);
    await queryRunner.query(`ALTER TABLE "movie" DROP COLUMN "rows"`);
  }
}
