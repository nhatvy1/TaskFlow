import type { MigrationInterface, QueryRunner } from 'typeorm'

// The DDL below is intentionally written on a single line per statement.
// SQLite stores the original SQL text in sqlite_master and TypeORM compares it
// textually during schema:log, so changing the formatting would report drift.
const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "users" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "username" text COLLATE NOCASE NOT NULL, "password" text NOT NULL, "full_name" text NOT NULL, "created_at" text NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"))`,
  `CREATE TABLE IF NOT EXISTS "boards" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "name" text NOT NULL, "owner_id" integer NOT NULL, "columns_version" integer NOT NULL DEFAULT (1), "created_at" text NOT NULL, "updated_at" text NOT NULL, CONSTRAINT "FK_a20a7418b96eda28e1318408472" FOREIGN KEY ("owner_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
  `CREATE TABLE IF NOT EXISTS "board_members" ("board_id" integer NOT NULL, "user_id" integer NOT NULL, "role" text NOT NULL, "joined_at" text NOT NULL, CONSTRAINT "FK_ca2c72a39c80199717012df3932" FOREIGN KEY ("board_id") REFERENCES "boards" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_a9989bac63c51805e59ce91a541" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, PRIMARY KEY ("board_id", "user_id"))`,
  `CREATE TABLE IF NOT EXISTS "board_columns" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "board_id" integer NOT NULL, "title" text NOT NULL, "position" integer NOT NULL, "created_at" text NOT NULL, CONSTRAINT "FK_55e6772f5b84a2fb358db473313" FOREIGN KEY ("board_id") REFERENCES "boards" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
  `CREATE TABLE IF NOT EXISTS "tasks" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "column_id" integer NOT NULL, "title" text NOT NULL, "description" text, "position" integer NOT NULL, "version" integer NOT NULL DEFAULT (1), "created_at" text NOT NULL, "updated_at" text NOT NULL, CONSTRAINT "FK_986f14173dba32448f3f3abb1c4" FOREIGN KEY ("column_id") REFERENCES "board_columns" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
  `CREATE INDEX IF NOT EXISTS "idx_board_members_user" ON "board_members" ("user_id") `,
  `CREATE INDEX IF NOT EXISTS "idx_boards_owner" ON "boards" ("owner_id") `,
  `CREATE INDEX IF NOT EXISTS "idx_board_columns_board" ON "board_columns" ("board_id", "position") `,
  `CREATE INDEX IF NOT EXISTS "idx_tasks_column" ON "tasks" ("column_id", "position") `,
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
    // Roll back by restoring the file backup (see docs/runbooks/database-migration.md).
  }
}
