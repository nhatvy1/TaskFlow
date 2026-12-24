# ADR-0002 — Baseline migration tương thích DB production đã có dữ liệu

- Trạng thái: Accepted
- Ngày: 2026-11-03

## Bối cảnh

`data/app.sqlite` đã có dữ liệu thật (users, boards, tasks). TypeORM cần một migration đầu
tiên để đánh dấu schema hiện tại, nhưng migration `CREATE TABLE` thông thường sẽ fail vì bảng
đã tồn tại.

## Quyết định

Migration `InitialSchema` dùng `CREATE TABLE IF NOT EXISTS` và `CREATE INDEX IF NOT EXISTS`,
tái tạo đúng schema hiện có (bao gồm `columns_version`, `version`).

- `up()`: idempotent trên DB rỗng lẫn DB đã có.
- `down()`: no-op. Không drop bảng/dữ liệu production.
- Rollback production thực hiện bằng restore file backup (xem `docs/runbooks/database-migration.md`).

## Hệ quả

- Lần deploy đầu tiên ghi nhận migration vào bảng `migrations` mà không đụng dữ liệu.
- Các migration sau dùng ALTER bình thường.
- Không thể rollback schema bằng `migration:revert` cho baseline; chấp nhận được vì rollback
  dùng backup.
