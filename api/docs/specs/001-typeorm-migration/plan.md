# Plan 001 — TypeORM Migration

## Kiến trúc đích

```
src/database/
  data-source.ts          # DataSource cho CLI + test
  database.module.ts      # TypeOrmModule.forRootAsync
  migrations/
    1700000000000-InitialSchema.ts
src/users/user.entity.ts
src/boards/board.entity.ts
src/boards/board-member.entity.ts
src/boards/board-column.entity.ts
src/boards/task.entity.ts
```

- `synchronize: false` ở mọi môi trường.
- Đăng ký entity qua `TypeOrmModule.forFeature([...])` trong từng module.
- `prepareDatabase` (driver better-sqlite3) set `journal_mode = WAL`, `foreign_keys = ON`.
- Transaction qua `DataSource.transaction`.

## Thứ tự thực hiện

| Phase | Nội dung | Exit criteria |
|-------|----------|---------------|
| 0 | Docs SDD, ADR, backup DB | docs merge được, DB backup tồn tại |
| 1 | Cài deps, data-source, module config, scripts | app khởi động, `migration:show` chạy |
| 2 | Entity | build pass, `schema:log` khớp schema hiện tại |
| 3 | Baseline migration | run trên DB copy + DB rỗng OK |
| 4 | Chuyển service (users → board-access → boards → columns → tasks) | test pass sau từng service |
| 5 | Seed + test | seed idempotent, test pass |
| 6 | CI/CD | workflow xanh, drift check |
| 7 | Dọn code cũ, README | không còn raw SQL/driver cũ trong src |

## Chi tiết kỹ thuật

### Entity ↔ bảng

| Entity | Table | Ghi chú |
|--------|-------|---------|
| `User` | `users` | `username` UNIQUE COLLATE NOCASE |
| `Board` | `boards` | `columnsVersion` ↔ `columns_version` |
| `BoardMember` | `board_members` | composite PK `(board_id, user_id)` |
| `BoardColumn` | `board_columns` | FK board, position |
| `Task` | `tasks` | FK column, `version` optimistic |

### Query phức tạp

- `findSummaries` (list board kèm `memberCount`) → `QueryBuilder` + `loadRelationCountAndMap`
  hoặc subquery `COUNT`.
- `getBoardDetail` → load board + members + columns + tasks; dựng object đúng shape
  `BoardDetail` để không đổi response.
- Reorder tasks/columns → transaction + update từng `position`.

### Timestamp

Giữ cột `TEXT`; set giá trị bằng `new Date().toISOString()` trong service để output giống hệt.
Không dùng `@CreateDateColumn`/`@UpdateDateColumn` ở baseline này.

### Migration baseline

```ts
export class InitialSchema1700000000000 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`CREATE TABLE IF NOT EXISTS users (...);`)
    // ... các bảng + index hiện có, dùng IF NOT EXISTS
  }
  async down() { /* intentionally no-op: không drop dữ liệu production */ }
}
```

`down` là no-op có chủ đích; rollback production dựa trên backup file (xem runbook).

### CLI scripts (package.json)

```
"typeorm": "typeorm-ts-node-commonjs -d src/database/data-source.ts",
"migration:generate": "npm run typeorm -- migration:generate",
"migration:run": "npm run typeorm -- migration:run",
"migration:revert": "npm run typeorm -- migration:revert",
"migration:show": "npm run typeorm -- migration:show",
"schema:log": "npm run typeorm -- schema:log"
```

## Kiểm thử

- Unit service: DataSource `:memory:` + `migrationsRun: true`.
- Test migration: chạy `runMigrations` 2 lần, lần 2 không làm gì.
- E2E: giữ test hiện tại; thêm test đọc board detail so sánh shape.

## CI/CD

Test workflow:
1. `npm ci`
2. `npm run lint`, `npm run build`, `npm test`
3. `npm run migration:run` trên DB tạm, sau đó `schema:log` và yêu cầu
   `"schema is up to date"`.

> Drift check chỉ chạy trên DB **mới tạo từ migration**. DB production hiện có
> FK/index đặt tên khác với metadata TypeORM nên `schema:log` có thể báo khác biệt;
> không dùng kết quả đó để kết luận migration sai và không bao giờ bật `synchronize`.

Deploy workflow:
1. `cp data/app.sqlite data/backup-$(date +%s).sqlite`
2. `npm ci && npm run build`
3. `npm run migration:run`
4. `pm2 reload`
5. Nếu bước 3 fail → dừng, không reload, restore backup theo runbook.
