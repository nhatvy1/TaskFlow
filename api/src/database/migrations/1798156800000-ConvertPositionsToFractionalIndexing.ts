import { generateNKeysBetween } from 'fractional-indexing'
import type { MigrationInterface, QueryRunner } from 'typeorm'

interface PositionRow {
  id: number
  groupId: number
}

async function backfillFractionalPositions(
  queryRunner: QueryRunner,
  table: 'board_columns' | 'tasks',
  selectSql: string,
): Promise<void> {
  const rows = (await queryRunner.query(selectSql)) as PositionRow[]
  const groups = new Map<number, PositionRow[]>()

  for (const row of rows) {
    const groupId = Number(row.groupId)
    const group = groups.get(groupId) ?? []
    group.push({ id: Number(row.id), groupId })
    groups.set(groupId, group)
  }

  for (const group of groups.values()) {
    const positions = generateNKeysBetween(null, null, group.length)

    for (const [index, row] of group.entries()) {
      await queryRunner.query(
        `UPDATE "${table}" SET "position_text" = $1 WHERE "id" = $2`,
        [positions[index], row.id],
      )
    }
  }
}

export class ConvertPositionsToFractionalIndexing1798156800000 implements MigrationInterface {
  name = 'ConvertPositionsToFractionalIndexing1798156800000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "board_columns" ADD COLUMN "position_text" text COLLATE "C"`,
    )
    await queryRunner.query(
      `ALTER TABLE "tasks" ADD COLUMN "position_text" text COLLATE "C"`,
    )

    await backfillFractionalPositions(
      queryRunner,
      'board_columns',
      `SELECT id, board_id AS "groupId"
       FROM board_columns
       ORDER BY board_id, position, id`,
    )
    await backfillFractionalPositions(
      queryRunner,
      'tasks',
      `SELECT id, column_id AS "groupId"
       FROM tasks
       ORDER BY column_id, position, id`,
    )

    await queryRunner.query(
      `ALTER TABLE "board_columns" ALTER COLUMN "position_text" SET NOT NULL`,
    )
    await queryRunner.query(
      `ALTER TABLE "tasks" ALTER COLUMN "position_text" SET NOT NULL`,
    )

    await queryRunner.query(`DROP INDEX IF EXISTS "idx_board_columns_board"`)
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_tasks_column"`)

    await queryRunner.query(
      `ALTER TABLE "board_columns" DROP COLUMN "position"`,
    )
    await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "position"`)

    await queryRunner.query(
      `ALTER TABLE "board_columns" RENAME COLUMN "position_text" TO "position"`,
    )
    await queryRunner.query(
      `ALTER TABLE "tasks" RENAME COLUMN "position_text" TO "position"`,
    )

    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_board_columns_board" ON "board_columns" ("board_id", "position")`,
    )
    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_tasks_column" ON "tasks" ("column_id", "position")`,
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "board_columns" ADD COLUMN "position_int" integer`,
    )
    await queryRunner.query(
      `ALTER TABLE "tasks" ADD COLUMN "position_int" integer`,
    )

    await queryRunner.query(
      `UPDATE "board_columns" AS target
       SET "position_int" = ordered.rank - 1
       FROM (
         SELECT id,
                ROW_NUMBER() OVER (
                  PARTITION BY board_id
                  ORDER BY position COLLATE "C", id
                ) AS rank
         FROM board_columns
       ) AS ordered
       WHERE target.id = ordered.id`,
    )
    await queryRunner.query(
      `UPDATE "tasks" AS target
       SET "position_int" = ordered.rank - 1
       FROM (
         SELECT id,
                ROW_NUMBER() OVER (
                  PARTITION BY column_id
                  ORDER BY position COLLATE "C", id
                ) AS rank
         FROM tasks
       ) AS ordered
       WHERE target.id = ordered.id`,
    )

    await queryRunner.query(
      `ALTER TABLE "board_columns" ALTER COLUMN "position_int" SET NOT NULL`,
    )
    await queryRunner.query(
      `ALTER TABLE "tasks" ALTER COLUMN "position_int" SET NOT NULL`,
    )

    await queryRunner.query(`DROP INDEX IF EXISTS "idx_board_columns_board"`)
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_tasks_column"`)

    await queryRunner.query(
      `ALTER TABLE "board_columns" DROP COLUMN "position"`,
    )
    await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "position"`)

    await queryRunner.query(
      `ALTER TABLE "board_columns" RENAME COLUMN "position_int" TO "position"`,
    )
    await queryRunner.query(
      `ALTER TABLE "tasks" RENAME COLUMN "position_int" TO "position"`,
    )

    await queryRunner.query(
      `CREATE INDEX "idx_board_columns_board" ON "board_columns" ("board_id", "position")`,
    )
    await queryRunner.query(
      `CREATE INDEX "idx_tasks_column" ON "tasks" ("column_id", "position")`,
    )
  }
}
