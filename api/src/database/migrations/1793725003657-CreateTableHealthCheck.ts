import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateTableHealthCheck1793725003657 implements MigrationInterface {
    name = 'CreateTableHealthCheck1793725003657'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "health_checks" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "status" text NOT NULL, "environment" text NOT NULL DEFAULT ('unknown'), "checked_at" text NOT NULL DEFAULT (datetime('now')))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "health_checks"`);
    }

}
