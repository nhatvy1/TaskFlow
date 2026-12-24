# Runbook — Database migration (SQLite + TypeORM)

## Môi trường database

| Môi trường  | `.env` file          | Database                | Dùng cho                          |
| ----------- | -------------------- | ----------------------- | --------------------------------- |
| development | `.env.development`   | `data/dev/app.sqlite`   | chạy local, thử migration trước   |
| production  | `.env.production`    | `data/prod/app.sqlite`  | dữ liệu thật, chỉ chạy khi deploy |
| CI          | biến `DATABASE_PATH` | `$RUNNER_TEMP/*.sqlite` | DB tạm, xoá sau mỗi lần chạy      |

Không bao giờ trỏ development vào file của production.

## Quy trình 2 stage: thử ở dev trước, rồi mới lên prod

1. Chạy migration trên database dev và kiểm tra schema:

   ```bash
   npm run migration:show:dev
   npm run migration:run:dev
   npm run schema:log:dev   # phải ra "schema is up to date"
   ```

2. Chạy test / kiểm tra app với DB dev:

   ```bash
   npm run test
   ```

3. Nếu dev OK, deploy mới chạy migration trên prod (workflow `deploy.yml`).
   Trước khi chạy tay trên prod, **bắt buộc backup** (xem dưới).

## Trước khi deploy production

1. Backup file DB (bắt buộc):
   ```bash
   mkdir -p data/backups
   node -e "const D=require('better-sqlite3');const db=new D('data/prod/app.sqlite');db.pragma('wal_checkpoint(TRUNCATE)');db.close();"
   cp data/prod/app.sqlite "data/backups/app-$(date +%Y%m%d-%H%M%S).sqlite"
   ```
2. Kiểm tra migration sẽ chạy:
   ```bash
   npm run migration:show:prod
   ```
3. Chạy migration:
   ```bash
   npm run migration:run:prod
   ```
4. Chỉ reload app khi migration thành công:
   ```bash
   pm2 reload api-kanban --update-env
   ```

## Khi migration fail

1. **Không** reload app.
2. Xem log lỗi; nếu DB đã bị thay đổi dở dang, dừng app:
   ```bash
   pm2 stop api-kanban
   ```
3. Restore backup:
   ```bash
   cp "data/backups/app-<timestamp>.sqlite" data/prod/app.sqlite
   rm -f data/prod/app.sqlite-wal data/prod/app.sqlite-shm
   ```
4. Khởi động lại phiên bản cũ:
   ```bash
   pm2 start ecosystem.config.js --env production
   ```

## Reset database dev

Dev có thể xoá và tạo lại bất cứ lúc nào:

```bash
rm -f data/dev/app.sqlite data/dev/app.sqlite-wal data/dev/app.sqlite-shm
npm run migration:run:dev
```

## Rollback một migration cụ thể (dev)

```bash
npm run migration:revert
```

Lưu ý: baseline `InitialSchema` có `down()` no-op — revert baseline không xoá dữ liệu.

## Kiểm tra drift schema (CI)

```bash
npm run migration:generate -- src/database/migrations/DriftCheck
git diff --exit-code src/database/migrations
```

Nếu có diff nghĩa là entity và migration lệch nhau → phải commit migration mới.
