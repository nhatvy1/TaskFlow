# ADR-0004 — Chuyển database từ SQLite sang PostgreSQL

- Trạng thái: Accepted
- Ngày: 2026-12-24
- Liên quan: ADR-0001, ADR-0002, ADR-0003

## Bối cảnh

Production chạy PM2 cluster 2 instance cùng Redis adapter, nhưng SQLite chỉ cho phép một
writer. Đồng thời các thao tác ghi theo board (tạo/sửa/xoá/reorder column và task) cần
serialize theo từng board để tránh trùng `position` hoặc mất cập nhật giữa các instance.
Dữ liệu production hiện có 26 users, 11 boards, 15 board members, 15 columns, 5 tasks và
đã được backup/kiểm tra integrity trước khi chuyển đổi.

## Quyết định

1. **Driver & kết nối:** dùng PostgreSQL với driver `pg` (`type: 'postgres'`), cấu hình qua
   `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`, tuỳ chọn `DB_SSL`,
   `DB_POOL_MAX`, `DB_LOGGING`. Bỏ hoàn toàn `DATABASE_PATH` và logic file SQLite khỏi
   runtime. Luôn `synchronize: false`; mọi thay đổi schema đi qua migration.
2. **Username case-insensitive:** dùng extension `citext` cho cột `users.username`, giữ
   unique constraint và query hiện tại. Nếu môi trường managed PG không cho tạo extension,
   dùng fallback unique index trên `lower(username)` và query `lower(username)` — ghi rõ
   trong runbook trước khi cutover.
3. **Timestamp:** giữ cột kiểu `text` chứa ISO UTC string (`new Date().toISOString()`)
   trong đợt này để không đổi JSON contract với `ui-react`. Bỏ default `datetime('now')`
   của SQLite; service/seed set timestamp tường minh. Dữ liệu cũ dạng
   `YYYY-MM-DD HH:mm:ss` được chuẩn hoá sang ISO UTC khi copy; `timestamptz` để sau.
4. **Migration baseline:** viết lại `InitialSchema` và `CreateTableHealthCheck` bằng DDL
   PostgreSQL (serial, `citext`, FK `ON DELETE CASCADE`, các index `idx_*` giữ tên cũ).
   `down()` là no-op; rollback dùng backup `pg_dump` hoặc restore DB.
5. **Copy dữ liệu:** script `src/database/migrate-sqlite-to-postgres.ts` đọc SQLite
   `readonly`, một transaction duy nhất, giữ nguyên ID, bỏ `health_checks`, chuẩn hoá
   timestamp, reset sequence và verify counts/checksum/FK/sequence/case-insensitivity.
6. **Đồng thời:** trong các transaction ghi theo board, lock dòng `boards` (`FOR UPDATE`)
   theo `boardId`; giữ optimistic concurrency bằng `version`/`columnsVersion`.
7. **Cutover:** offline maintenance window, dừng app cũ, backup SQLite lần cuối, chạy
   migration + copy + verify trên PG mới, chỉ start API mới khi PASS; giữ backup SQLite
   theo retention để rollback.

## Hệ quả

Tích cực:
- Loại bỏ giới hạn single-writer, hỗ trợ nhiều instance API an toàn hơn.
- Có transaction/lock đúng giữa nhiều instance; migration có version và test trên PG thật.
- HTTP/WebSocket contract và shape JSON giữ nguyên.

Tiêu cực / lưu ý:
- Cần vận hành PostgreSQL (backup `pg_dump`, restore, quyền `citext`).
- `better-sqlite3` chỉ còn là devDependency cho script copy; xoá hẳn ở Phase 9 sau khi ổn định.
- Timestamp vẫn là `text` ISO UTC, chưa phải `timestamptz`.
