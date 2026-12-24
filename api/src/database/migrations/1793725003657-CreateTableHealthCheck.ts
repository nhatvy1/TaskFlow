import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateTableHealthCheck1793725003657 implements MigrationInterface {
  name = 'CreateTableHealthCheck1793725003657'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "health_checks" (
      "id" SERIAL NOT NULL,
      "status" text NOT NULL,
      "environment" text NOT NULL DEFAULT 'unknown',
      "checked_at" text NOT NULL,
      CONSTRAINT "PK_7c8d9e0f1a2b3c4d5e6f7a8b9c0" PRIMARY KEY ("id")
    )`)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "health_checks"`)
  }
}
