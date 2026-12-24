# ADR-0001 — Dùng TypeORM thay raw SQL + better-sqlite3 trực tiếp

- Trạng thái: Accepted
- Ngày: 2026-11-03

## Bối cảnh

Lớp truy cập dữ liệu hiện tại inject `better-sqlite3` qua token `DATABASE`, viết raw SQL trong
service và tự quản lý schema bằng `initializeSchema`. Không có migration, khó test, khó phát
hiện thay đổi schema trong CI.

## Quyết định

Dùng TypeORM với driver `better-sqlite3`, giữ nguyên file DB và contract API.

## Hệ quả

Tích cực:
- Migration có version, chạy được trong CI/CD.
- Repository/QueryBuilder giảm SQL lặp lại, dễ test với DB in-memory.
- Quan hệ entity rõ ràng.

Tiêu cực:
- Toàn bộ service chuyển sang async.
- Thêm dependency và một lớp abstraction.
- Cần kỷ luật: luôn `synchronize: false`, mọi thay đổi schema phải qua migration.
