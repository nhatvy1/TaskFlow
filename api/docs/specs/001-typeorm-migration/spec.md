# Spec 001 — Chuyển lớp truy cập dữ liệu sang TypeORM

- Trạng thái: Draft → Approved (bắt đầu triển khai)
- Ngày: 2026-11-03
- Owner: backend
- Liên quan: ADR-0001, ADR-0002, ADR-0003

## 1. Bối cảnh

Backend NestJS 11 đang dùng `better-sqlite3` trực tiếp (`src/database/database.module.ts`),
schema tạo bằng raw SQL trong `src/database/schema.ts`, và toàn bộ truy vấn viết tay trong
các service. Cách này chạy tốt nhưng:

- Không có migration: thay đổi schema phải sửa `schema.ts` + `addColumnIfMissing`.
- Query rải rác, khó tái sử dụng, khó test.
- Chưa có bước kiểm soát schema trong CI/CD.

## 2. Mục tiêu

1. Thay lớp truy cập dữ liệu bằng TypeORM, giữ driver `better-sqlite3` và file DB hiện tại.
2. Có migration rõ ràng, chạy được trên DB rỗng và DB production đã có dữ liệu.
3. Không thay đổi API công khai (REST/WebSocket) và shape JSON trả về.
4. Tích hợp migration vào CI/CD: chặn schema drift và chạy migration trước khi reload app.
5. Giảm code raw SQL, tập trung logic vào entity/repository.

## 3. Ràng buộc cứng

> **KHÔNG được xoá `data/app.sqlite` hoặc xoá/tạo lại bảng đang có dữ liệu.**

- Không chạy `DROP TABLE`, không `synchronize: true`, không xoá file DB trong mọi bước.
- Baseline migration dùng `CREATE TABLE IF NOT EXISTS`; `down()` là no-op.
- Mọi thử nghiệm migration chạy trên **bản copy** (`/tmp/...`), không chạy thử trên file thật.
- Backup trước khi deploy là bắt buộc, nhưng backup không thay thế cho việc giữ nguyên DB.

## 4. Ngoài phạm vi

- Không đổi SQLite sang Postgres/MySQL.
- Không đổi framework, không đổi contract REST/WebSocket.
- Không thêm caching/ORM layer thứ hai.

## 4. Yêu cầu chức năng

- FR-1: Ánh xạ 5 bảng hiện có (`users`, `boards`, `board_members`, `board_columns`, `tasks`)
  sang entity với đúng tên cột snake_case.
- FR-2: Giữ nguyên quan hệ FK + `ON DELETE CASCADE`, index và composite PK của `board_members`.
- FR-3: Các thao tác nhiều bước (tạo board + member, xoá column + reorder, move task) chạy
  trong transaction.
- FR-4: Lỗi unique constraint trả về `ConflictException` như hiện tại.
- FR-5: Seed script hoạt động lại được, idempotent.
- FR-6: CLI migration: `generate`, `run`, `revert`, `show`.

## 5. Yêu cầu phi chức năng

- NFR-1: API response giữ nguyên (timestamp vẫn là chuỗi ISO/TEXT).
- NFR-2: Test hiện có vẫn xanh; thêm test migration idempotent.
- NFR-3: Migration chạy < 5 giây trên DB vài MB, không downtime dài.
- NFR-4: `npm ci` trong CI phải pass (xem ADR-0003).

## 6. Acceptance criteria

- [ ] `npm run build` và `npm run lint` pass.
- [ ] `npm test` pass.
- [x] Trên bản copy DB production: `migration:run` thành công, dữ liệu giữ nguyên, `migration:show` không còn pending.
- [x] Trên DB rỗng: `migration:run` tạo đủ bảng/index/FK.
- [x] `schema:log` sạch trên DB mới tạo từ migration (drift check dùng DB mới; DB legacy có FK/index đặt tên khác nên TypeORM có thể báo drift — tuyệt đối không chạy `synchronize` trên DB thật).
- [ ] Deploy workflow backup DB và chạy migration trước `pm2 reload`.
- [ ] Không còn import `better-sqlite3` trong `src/` (trừ driver TypeORM).

## 7. Giả định đã chốt

| # | Quyết định | Lý do |
|---|-----------|-------|
| 1 | DB production đang có dữ liệu → baseline migration dùng `IF NOT EXISTS` | Tránh xoá/tạo lại bảng |
| 2 | Giữ timestamp dạng string/TEXT | Không breaking JSON response |
| 3 | Ánh xạ cột bằng `name` tường minh | Rõ ràng, không thêm dependency naming strategy |
| 4 | Rollback = restore file backup + `migration:revert` | SQLite đơn giản, chấp nhận downtime ngắn |
| 5 | Giữ `better-sqlite3@13`, dùng `.npmrc` legacy-peer-deps | Peer range của TypeORM chưa cập nhật v13 (ADR-0003) |

## 8. Rủi ro

- TypeORM API async → phải sửa call sites sync (auth, guard, gateway).
- `migration:generate` có thể sinh diff do khác biệt kiểu dữ liệu → phải review kỹ baseline.
- Chạy migration trên file DB đang mở bởi PM2 → phải stop/reload đúng thứ tự.
