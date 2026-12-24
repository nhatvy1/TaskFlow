# Research 001 — Lựa chọn kỹ thuật

## Driver

| Phương án | Ưu | Nhược |
|-----------|----|-------|
| `better-sqlite3` (giữ) | Đồng bộ, nhanh, đã dùng, không đổi file DB | API TypeORM vẫn async |
| `sqlite3` | Driver TypeORM phổ biến | Native lib khác, chậm hơn |
| `sqljs` | Không cần native | Chậm, không phù hợp production |

**Chọn:** `better-sqlite3`.

## Phiên bản

- TypeORM 1.1.2 khai báo peer `better-sqlite3@^12.0.0`; project đang dùng `13.0.3`.
- Hạ `better-sqlite3` về 12 có thể ảnh hưởng prebuilt binary trên Node 26 trong CI.
- **Chọn:** giữ 13 + `.npmrc legacy-peer-deps=true`; theo dõi khi TypeORM nâng peer range.

## Naming strategy

- `typeorm-naming-strategies` (SnakeNamingStrategy): gọn, nhưng thêm dependency và hành vi
  ngầm khó debug.
- `@Column({ name: 'full_name' })`: tường minh, không phụ thuộc.
- **Chọn:** tường minh (chỉ 5 entity).

## Baseline migration cho DB đã có dữ liệu

| Cách | Kết quả |
|------|---------|
| `CREATE TABLE` thường | Fail trên DB production đã có bảng |
| `CREATE TABLE IF NOT EXISTS` | Chạy được cả DB rỗng và DB có sẵn |
| `synchronize: true` lần đầu | Rủi ro mất/đổi dữ liệu |

**Chọn:** baseline `IF NOT EXISTS`, `down()` no-op, rollback bằng backup file.

## TypeORM 1.x vs 0.3.x

Cả hai đều khai báo peer `better-sqlite3 <= 12`. `@nestjs/typeorm@12` hỗ trợ cả hai.
**Chọn:** TypeORM 1.1.2 (bản stable mới nhất tại thời điểm migrate).
