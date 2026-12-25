# Database (TypeORM / Prisma)
- `undefined` in `where`: Prisma drops the condition (`deleteMany` may delete everything, `findFirst` may return an arbitrary row); TypeORM 0.3 does the same by default. Check version and config.
- Dependent writes belong in one transaction, and every query inside must use `manager` (TypeORM) or `tx` (Prisma).
- No HTTP or queue calls inside a transaction; run side effects after commit (consider an outbox).
- Read-then-write (stock, balance, duplicate checks) is race-prone: use conditional updates, locks or unique constraints.
- N+1: queries in loops or `Promise.all` over large lists; lazy relations.
- Lists need pagination, a stable `orderBy`, and only the needed columns.
- Are filter, join and sort columns indexed?
- Schema changes need migrations safe for rolling deploys; no `synchronize: true` in production.
- Never store money as float.
