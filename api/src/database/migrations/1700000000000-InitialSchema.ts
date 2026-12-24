import type { MigrationInterface, QueryRunner } from 'typeorm'

// PostgreSQL baseline schema. The DDL is written as explicit PostgreSQL
// statements (SERIAL, citext, ON DELETE CASCADE, named indexes).
const STATEMENTS = [
  `CREATE EXTENSION IF NOT EXISTS "citext"`,
  `CREATE TABLE IF NOT EXISTS "users" (
    "id" SERIAL NOT NULL,
    "username" citext NOT NULL,
    "password" text NOT NULL,
    "full_name" text NOT NULL,
    "created_at" text NOT NULL,
    CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"),
    CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "boards" (
    "id" SERIAL NOT NULL,
    "name" text NOT NULL,
    "owner_id" integer NOT NULL,
    "columns_version" integer NOT NULL DEFAULT 1,
    "created_at" text NOT NULL,
    "updated_at" text NOT NULL,
    CONSTRAINT "PK_2b7d0f1e7a1c9b9d1a1f6b8b3a5" PRIMARY KEY ("id"),
    CONSTRAINT "FK_a20a7418b96eda28e1318408472" FOREIGN KEY ("owner_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
  )`,
  `CREATE TABLE IF NOT EXISTS "board_members" (
    "board_id" integer NOT NULL,
    "user_id" integer NOT NULL,
    "role" text NOT NULL,
    "joined_at" text NOT NULL,
    CONSTRAINT "PK_3f0e5a1d6b9c8a7e4d2b1c3f4a5" PRIMARY KEY ("board_id", "user_id"),
    CONSTRAINT "FK_ca2c72a39c80199717012df3932" FOREIGN KEY ("board_id") REFERENCES "boards" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    CONSTRAINT "FK_a9989bac63c51805e59ce91a541" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
  )`,
  `CREATE TABLE IF NOT EXISTS "board_columns" (
    "id" SERIAL NOT NULL,
    "board_id" integer NOT NULL,
    "title" text NOT NULL,
    "position" integer NOT NULL,
    "created_at" text NOT NULL,
    CONSTRAINT "PK_5a6b7c8d9e0f1a2b3c4d5e6f7a8" PRIMARY KEY ("id"),
    CONSTRAINT "FK_55e6772f5b84a2fb358db473313" FOREIGN KEY ("board_id") REFERENCES "boards" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
  )`,
  `CREATE TABLE IF NOT EXISTS "tasks" (
    "id" SERIAL NOT NULL,
    "column_id" integer NOT NULL,
    "title" text NOT NULL,
    "description" text,
    "position" integer NOT NULL,
    "version" integer NOT NULL DEFAULT 1,
    "created_at" text NOT NULL,
    "updated_at" text NOT NULL,
    CONSTRAINT "PK_6b7c8d9e0f1a2b3c4d5e6f7a8b9" PRIMARY KEY ("id"),
    CONSTRAINT "FK_986f14173dba32448f3f3abb1c4" FOREIGN KEY ("column_id") REFERENCES "board_columns" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
  )`,
  `CREATE INDEX IF NOT EXISTS "idx_board_members_user" ON "board_members" ("user_id")`,
  `CREATE INDEX IF NOT EXISTS "idx_boards_owner" ON "boards" ("owner_id")`,
  `CREATE INDEX IF NOT EXISTS "idx_board_columns_board" ON "board_columns" ("board_id", "position")`,
  `CREATE INDEX IF NOT EXISTS "idx_tasks_column" ON "tasks" ("column_id", "position")`,
]

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000'

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const statement of STATEMENTS) {
      await queryRunner.query(statement)
    }
  }

  async down(): Promise<void> {
    // Intentionally no-op: the baseline must never drop production data.
    // Roll back by restoring the database dump/backup (see
    // docs/runbooks/database-migration.md).
  }
}
