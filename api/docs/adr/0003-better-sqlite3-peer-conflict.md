# ADR-0003 — Giữ better-sqlite3@13 và dùng legacy-peer-deps

- Trạng thái: Accepted (tạm thời)
- Ngày: 2026-11-03

## Bối cảnh

Project dùng `better-sqlite3@13.0.3`. TypeORM 1.1.2 (và 0.3.x) khai báo peer
`better-sqlite3@^12.0.0`. `npm install` thất bại với ERESOLVE.

## Các phương án

1. Hạ `better-sqlite3` về 12 → có thể mất prebuilt binary cho Node 26 (CI matrix 24, 26).
2. Giữ 13 + `--legacy-peer-deps` → driver TypeORM chỉ dùng API ổn định của better-sqlite3.
3. Chuyển sang driver `sqlite3` → thay native lib, không mong muốn.

## Quyết định

Chọn phương án 2: giữ `better-sqlite3@13.0.3`, thêm `.npmrc` với `legacy-peer-deps=true`
để `npm ci` hoạt động trong CI.

## Hệ quả

- Không bị chặn bởi peer range lỗi thời.
- `.npmrc` ảnh hưởng toàn repo; cần review định kỳ.
- Khi TypeORM nâng peer lên `^13`, xoá `.npmrc` và chạy lại `npm install`.
- Đã xác minh driver hoạt động trên 13 bằng test kết nối + migration.
