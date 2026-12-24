# API Contract — bất biến trong quá trình migrate

Migration **không được** thay đổi các contract sau. Dùng file này để review diff.

## Kiểu dữ liệu trả về

- `createdAt`, `updatedAt`, `joinedAt`: string (ISO 8601 hoặc `YYYY-MM-DD HH:MM:SS` như hiện tại).
- `id`, `position`, `version`, `columnsVersion`, `memberCount`: number.
- `description`: string | null.

## Endpoint

| Method | Path | Response shape |
|--------|------|----------------|
| POST | `/auth/login` | `{ accessToken, user: PublicUser }` |
| GET | `/users/me` | `PublicUser` |
| GET | `/boards` | `BoardSummary[]` |
| POST | `/boards` | `BoardDetail` |
| GET | `/boards/:id` | `BoardDetail` |
| PATCH | `/boards/:id` | `BoardDetail` |
| DELETE | `/boards/:id` | 204 |
| POST | `/boards/:id/members` | `BoardMember` |
| DELETE | `/boards/:id/members/:userId` | 204 |
| POST | `/boards/:id/columns` | `BoardColumn` |
| PATCH | `/boards/:id/columns/:columnId` | `BoardColumn` |
| DELETE | `/boards/:id/columns/:columnId` | 204 |
| POST | `/boards/:id/columns/reorder` | `BoardColumn[]` |
| POST | `/boards/:id/columns/:columnId/tasks` | `BoardTask` |
| PATCH | `/boards/:id/columns/:columnId/tasks/:taskId` | `BoardTask` |
| DELETE | `/boards/:id/columns/:columnId/tasks/:taskId` | 204 |
| POST | `/boards/:id/columns/:columnId/tasks/:taskId/move` | `BoardTask` |

## Lỗi

- Username trùng → `409 Conflict`.
- Không phải member → `404 Not Found` ("Board not found").
- Không phải owner → `403 Forbidden`.

## WebSocket events

Giữ nguyên tên event và payload trong `src/boards/realtime.gateway.ts` và
`src/chat/chat.gateway.ts`.
