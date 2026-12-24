# Tasks 001 — TypeORM Migration

## Phase 0 — Chuẩn bị

- [x] T1 Tạo cấu trúc `docs/specs`, `docs/adr`, `docs/runbooks`
- [x] T2 Viết `spec.md`, `plan.md`, `tasks.md`
- [x] T3 Viết ADR-0001, ADR-0002, ADR-0003
- [x] T4 Viết runbook migration/rollback
- [x] T5 Backup `data/app.sqlite` trước khi đổi code (đã copy sang `/tmp/opencode`)

## Phase 1 — Cấu hình

- [x] T6 Cài `@nestjs/typeorm`, `typeorm`
- [x] T7 Thêm `.npmrc` (`legacy-peer-deps=true`)
- [x] T8 Tạo `src/database/data-source.ts`
- [x] T9 Đổi `DatabaseModule` sang `TypeOrmModule.forRootAsync`
- [x] T10 Thêm scripts migration vào `package.json`

## Phase 2 — Entity

- [x] T11 `UserEntity`
- [x] T12 `BoardEntity` (FK + index)
- [x] T13 `BoardMemberEntity` (composite PK + FK)
- [x] T14 `BoardColumnEntity` (FK + index)
- [x] T15 `TaskEntity` (FK + index)
- [x] T16 Đăng ký `forFeature` ở `UsersModule` và `BoardsModule`

## Phase 3 — Baseline migration

- [x] T17 Viết `InitialSchema` migration (DDL khớp TypeORM, `IF NOT EXISTS`)
- [x] T18 Kiểm tra `migration:run` trên DB copy có dữ liệu (26/11/15/15/5 giữ nguyên)
- [x] T19 Kiểm tra `migration:run` trên DB rỗng
- [x] T20 `schema:log` sạch trên DB mới tạo từ migration

## Phase 4 — Chuyển service

- [x] T21 `UsersService`
- [x] T22 `BoardAccessService`
- [x] T23 `BoardsService`
- [x] T24 `ColumnsService`
- [x] T25 `TasksService`
- [x] T26 Cập nhật `AuthService`/controller/guard/gateway cho async

## Phase 5 — Seed & test

- [x] T27 Chuyển `seed.ts` sang DataSource
- [x] T28 Thêm test migration idempotent + giữ dữ liệu cũ
- [x] T29 Chạy `npm test`, `npm run build`, `npm run lint`

## Phase 6 — CI/CD

- [x] T30 Test workflow: lint/build + migration + drift check trên DB mới
- [x] T31 Deploy workflow: checkpoint WAL + backup + `migration:run` trước reload

## Phase 7 — Dọn dẹp

- [x] T32 Xoá `database.constants.ts`, `database.types.ts`, `schema.ts` (không còn import)
- [x] T33 Xoá `@types/better-sqlite3` (không còn dùng)
- [x] T34 Cập nhật README + đánh dấu ADR completed
