# Runbook — Database migration (SQLite → PostgreSQL + TypeORM)

## Môi trường database

| Môi trường  | `.env` file        | Database (PostgreSQL) | Dùng cho |
| ----------- | ------------------ | --------------------- | -------- |
| development | `.env.development` | `taskflow_dev`        | chạy local, thử migration trước |
| test / CI   | `.env.test`        | `taskflow_test`       | unit/integration/e2e; luôn là DB riêng `*_test` |
| production  | `.env.production`  | `taskflow_prod`       | dữ liệu thật; secret `DB_*` truyền qua server/CI, không commit |

Cấu hình kết nối: `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`;
tuỳ chọn `DB_SSL=true`, `DB_POOL_MAX` (mặc định 10), `DB_LOGGING=true`, `REDIS_URL`
(mặc định `redis://localhost:6379`).

- Luôn `synchronize: false`. Mọi thay đổi schema phải qua migration.
- Không bao giờ trỏ dev/test vào database production.
- Không xoá `data/prod/app.sqlite`, `data/dev/app.sqlite` hay backup cho tới khi cutover ổn định
  và hết retention (xem ADR-0004).

## Chuẩn bị PostgreSQL local (Docker)

```bash
cd api
docker compose up -d
# role taskflow_dev / DB taskflow_dev + taskflow_test (init script chỉ chạy lần đầu với volume mới)
docker compose ps
```

Nếu team đã có PostgreSQL local (16/17/18), tạo role/DB tương ứng với `.env.development` /
`.env.test`; đảm bảo user có quyền trên schema `public` và tạo extension `citext`
(PG 13+ coi `citext` là trusted extension, DB owner tạo được).

Kiểm tra nhanh:

```bash
npm run migration:show:dev
```

### Fallback nếu không được tạo extension `citext`

Migration baseline tạo `CREATE EXTENSION IF NOT EXISTS citext` và cột `users.username` kiểu
`citext`. Trên managed PG không cho tạo extension, phải chuyển sang phương án fallback **trước
khi cutover**:

1. Đổi migration/entity `username` về `text`, thêm `CREATE UNIQUE INDEX uq_users_username_lower ON users (lower(username))`.
2. Đổi `UsersService.findByUsername` sang `lower(username) = lower($1)`.
3. Chạy lại toàn bộ test (bao gồm e2e duplicate username khác hoa/thường) trước khi deploy.

## Migrations

```bash
# xem / chạy migration (mặc định development)
npm run migration:show
npm run migration:run

# chỉ định môi trường
npm run migration:show:dev
npm run migration:run:dev
npm run migration:show:prod
npm run migration:run:prod

# tạo migration mới sau khi đổi entity (chỉ khi phát triển schema mới)
npm run migration:generate -- src/database/migrations/DescriptiveName

# dev only: revert migration gần nhất (baseline down() là no-op, không xoá dữ liệu)
npm run migration:revert
```

Schema baseline gồm 2 migration:

- `1700000000000-InitialSchema`: `users` (`citext` username), `boards`, `board_members`,
  `board_columns`, `tasks`, FK `ON DELETE CASCADE`, 4 index `idx_*`.
- `1793725003657-CreateTableHealthCheck`: `health_checks` (không có cột drift `demo`).

Migration chạy lần 2 phải báo `No migrations are pending`.

### Kiểm tra drift schema / CI

Chạy trên database **mới dựng từ migration** (CI dùng `taskflow_test` vừa tạo):

```bash
npm run migration:run
npm run schema:log
# phải ra: "Your schema is up to date - there are no queries to be executed by schema synchronization."
```

Nếu `schema:log` báo query khác nghĩa là entity/migration lệch nhau → sửa bằng migration mới,
không bật `synchronize`.

CI (`/.github/workflows/test.yml`) dùng PostgreSQL + Redis service (`DB_PORT=55432`,
`REDIS_URL=redis://localhost:56379`), chạy migration trên DB sạch, chạy lại migration lần 2,
`schema:log`, `npm test`, `npm run test:e2e`.

## Reset database dev

Chỉ áp dụng cho dev; **không** chạy trên prod:

```bash
cd api
docker compose down -v      # xoá volume PostgreSQL dev
docker compose up -d
npm run migration:run:dev
npm run seed
```

Nếu dùng PostgreSQL local không qua compose: drop/recreate database `taskflow_dev` (hoặc chỉ
drop các bảng trong schema `public`), rồi `npm run migration:run:dev`.

## Seed dev

```bash
npm run seed
```

Idempotent: chạy lần 2 in `Seed data already exists` và không tạo trùng user/board.
Tài khoản demo: `alice` / `bob` / `carol`, mật khẩu `password123`.

## Copy dữ liệu SQLite → PostgreSQL

Script: `src/database/migrate-sqlite-to-postgres.ts` (đọc SQLite `readonly`, một transaction
duy nhất, giữ ID, bỏ `health_checks`, chuẩn hoá timestamp về ISO UTC, reset sequence, verify
trong cùng transaction trước khi commit).

```bash
# copy + verify (source phải chỉ định tường minh, không tự lấy file prod)
npm run db:copy-sqlite -- --source /path/to/app.sqlite

# verify lại dữ liệu đã copy (không ghi gì)
npm run db:verify-migration -- --source /path/to/app.sqlite

# target đã có dữ liệu: mặc định script REFUSE; chỉ ghi đè khi truyền cờ rõ ràng
npm run db:copy-sqlite -- --source /path/to/app.sqlite --truncate-target

# production: bắt buộc thêm --confirm-production
NODE_ENV=production npm run db:copy-sqlite -- --source /path/to/backup.sqlite --confirm-production
```

An toàn:

- Source đọc `readonly`; không sửa/xoá file SQLite gốc.
- Kiểm tra source: `integrity_check`, `foreign_key_check`, không duplicate `lower(username)`.
- Yêu cầu migration PostgreSQL đã chạy.
- Toàn bộ insert + verify + reset sequence trong một transaction; lỗi bất kỳ → rollback.
- Verify: counts, max ID, so sánh full rows + sha256, timestamp ISO UTC, FK orphan,
  username case-insensitive (select + insert duplicate phải lỗi `23505`), sequence next > maxId.
- Nếu target có dữ liệu và không có `--truncate-target`: báo FAIL/exit 1, không đổi dữ liệu.
- Copy bản sao prod hiện tại (26 users / 11 boards / 15 members / 15 columns / 5 tasks) mất
  ~30–50ms; tổng CLI ~1s.

## Backup & restore PostgreSQL

Backup định kỳ / trước mỗi deploy (khuyến nghị cron hằng ngày + retention):

```bash
mkdir -p data/backups
PGPASSWORD="$DB_PASSWORD" pg_dump \
  -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" -d "$DB_NAME" \
  -Fc -f "data/backups/pg-$(date +%Y%m%d-%H%M%S).dump"
```

Restore (chỉ vào database đích, xác nhận đúng tên trước khi chạy):

```bash
PGPASSWORD="$DB_PASSWORD" pg_restore \
  -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" -d "$DB_NAME" \
  --clean --if-exists "data/backups/pg-<timestamp>.dump"
```

Thử restore định kỳ vào database tạm để xác nhận backup dùng được.

## Cutover production (maintenance window ~15–30 phút)

> Chỉ thực hiện khi có phê duyệt. Deploy workflow đã tắt auto-deploy (chỉ chạy khi biến
> repository `PG_AUTO_DEPLOY=true` hoặc dispatch tay); không để CI tự reload app trước khi copy.

### Chuẩn bị trước

1. Build/release artifact code mới sẵn sàng nhưng **chưa start**; giữ artifact bản cũ để rollback.
2. Tạm dừng auto-deploy (không set `PG_AUTO_DEPLOY=true`; hoặc disable workflow nếu cần).
3. Tạo PostgreSQL prod database/user riêng; kiểm tra kết nối từ server, quyền tạo extension
   `citext` (hoặc áp dụng fallback lower-index đã test trước).
4. Chuẩn bị env prod mới (`DB_HOST/PORT/USERNAME/PASSWORD/NAME`, `DB_SSL`, `DB_POOL_MAX`) trên
   server/CI secrets; vẫn giữ env SQLite cũ để rollback.
5. Thông báo maintenance window.

### Thực hiện

1. Dừng app cũ để không còn ghi SQLite:
   ```bash
   pm2 stop api-kanban
   ```
   Xác nhận không còn process API dùng file SQLite (`pm2 list`, `lsof` nếu có).
2. Backup SQLite lần cuối + checkpoint WAL, verify integrity, ghi sha256:
   ```bash
   mkdir -p data/backups
   node -e "const D=require('better-sqlite3');const db=new D('data/prod/app.sqlite');db.pragma('wal_checkpoint(TRUNCATE)');db.close();"
   cp data/prod/app.sqlite "data/backups/pre-pg-$(date +%Y%m%d-%H%M%S).sqlite"
   # + copy app.sqlite-wal / app.sqlite-shm nếu có
   node -e "const D=require('better-sqlite3');const db=new D('data/backups/pre-pg-<timestamp>.sqlite',{readonly:true});console.log(db.pragma('integrity_check'));db.close();"
   sha256sum data/backups/pre-pg-*.sqlite
   ```
   Không xoá file gốc `data/prod/app.sqlite`.
3. Chạy migration PostgreSQL trên DB prod mới:
   ```bash
   NODE_ENV=production npm run migration:run:prod
   npm run migration:show:prod   # cả 2 migration [X]
   ```
4. Copy dữ liệu từ file SQLite vừa backup sang PG prod:
   ```bash
   NODE_ENV=production npm run db:copy-sqlite -- \
     --source "data/backups/pre-pg-<timestamp>.sqlite" \
     --confirm-production
   ```
   Chờ log PASS toàn bộ (counts, checksum, FK, timestamp, case-insensitive, sequence).
5. Kiểm tra nhanh bằng SQL: counts, vài user/board, `length`/timestamp, sequence next > max id.
6. Nếu mọi bước PASS: start API mới và xác nhận log kết nối PG thành công:
   ```bash
   pm2 start ecosystem.config.js --env production
   # hoặc pm2 reload api-kanban --update-env nếu đã có process
   ```
7. Smoke test prod: `GET /health`, login tài khoản thật (không log password), mở board
   list/detail, kiểm tra `memberCount` là number, columns/tasks; tạo/sửa/move task trên board
   test hoặc chỉ đọc nếu không muốn ghi dữ liệu thật; mở 2 client WebSocket kiểm tra realtime.
8. Mở lại traffic; theo dõi log/độ trễ/5xx ít nhất 24h.
9. Kết thúc maintenance: chỉ bật lại auto-deploy (`PG_AUTO_DEPLOY=true`) sau khi ổn định; giữ
   backup SQLite ít nhất 7–30 ngày, chỉ xoá sau khi có backup `pg_dump` định kỳ và xác nhận ổn định.

### Rollback nếu bước 3–7 fail

1. **Không** mở traffic; nếu API mới đã start thì dừng lại.
2. Lỗi trong lúc copy: transaction đã rollback. Có thể drop/recreate database PG mới (chỉ DB
   dedicated), sửa nguyên nhân rồi chạy lại bước 3–4.
3. Nếu đã start API mới và cần quay lại SQLite: dừng API mới, deploy lại artifact cũ với env
   SQLite cũ trỏ về `data/prod/app.sqlite` (file gốc không bị sửa vì script mở read-only) hoặc
   restore từ `data/backups/pre-pg-<timestamp>.sqlite`, start app cũ, smoke test.
4. Ghi nhận dữ liệu mới tạo trên PG sau cutover sẽ không có trong SQLite (chấp nhận trong
   maintenance ngắn).
5. Luôn giữ backup SQLite bất biến; không chạy migration SQLite mới lên file prod cũ sau cutover.

## Deploy workflow (`deploy.yml`)

- Tự động chạy sau `Run Tests` chỉ khi repository variable `PG_AUTO_DEPLOY=true`.
- Trước migration: `migration:show:prod`, backup `pg_dump` (nếu runner có `pg_dump`; nếu không
  sẽ cảnh báo — phải backup tay), rồi `migration:run:prod`.
- Reload/start PM2 chỉ khi `workflow_dispatch` có `reload_app=true` hoặc `PG_AUTO_DEPLOY=true`.
- Trong lần cutover đầu tiên **không** bật `PG_AUTO_DEPLOY`/`reload_app`; làm theo runbook trên
  (stop → backup → migration → copy → verify → start tay).
