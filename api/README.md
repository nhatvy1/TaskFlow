<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Database & migrations

The app uses TypeORM with PostgreSQL (`pg`). Connection is configured via
`DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`, plus optional
`DB_SSL`, `DB_POOL_MAX` (default 10), `DB_LOGGING` and `REDIS_URL`:

| Environment | `.env` file        | Database                                                                                          |
| ----------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| development | `.env.development` | `taskflow_dev`                                                                                    |
| test / CI   | `.env.test`        | `taskflow_test` (`*_test`)                                                                        |
| production  | `.env.production`  | `taskflow_prod` (copy from `.env.production.example`; inject secrets via server/CI, never commit) |

For local development a PostgreSQL container is provided:

```bash
docker compose up -d
```

Migration files are **not** recreated or dropped by migrations. Never enable
`synchronize`; every schema change goes through a migration.

```bash
# inspect / apply migrations (uses NODE_ENV, defaults to development)
npm run migration:show
npm run migration:run

# target a specific environment explicitly
npm run migration:show:dev
npm run migration:run:dev
npm run migration:show:prod
npm run migration:run:prod

# create a new migration after changing an entity
npm run migration:generate -- src/database/migrations/DescriptiveName

# revert the last migration (dev only; baseline down() is a no-op)
npm run migration:revert

# check entity/schema drift on a database built from migrations
npm run schema:log
npm run schema:log:dev
npm run schema:log:prod

# seed demo data (idempotent)
npm run seed
```

### SQLite → PostgreSQL data copy

SQLite files are kept read-only as fallback/archive until cutover is stable.
Use the copy/verify script (single transaction, keeps IDs, normalizes
timestamps to ISO UTC, skips `health_checks`, resets sequences, verifies
counts/checksum/FK/sequence/case-insensitive username):

```bash
npm run db:copy-sqlite -- --source /path/to/app.sqlite
npm run db:verify-migration -- --source /path/to/app.sqlite

# production copy requires explicit confirmation
NODE_ENV=production npm run db:copy-sqlite -- --source /path/to/backup.sqlite --confirm-production
```

Rules:

- Never delete `data/prod/app.sqlite`, `data/dev/app.sqlite` or backups until the
  PostgreSQL cutover has been stable for the retention period.
- Back up SQLite before touching data; take `pg_dump` backups for PostgreSQL.
- Read the cutover/rollback runbook before deploying:
  `docs/runbooks/database-migration.md`.
- Design docs: `docs/specs/001-typeorm-migration/`, decisions in `docs/adr/`
  (PostgreSQL migration in `docs/adr/0004-postgresql-migration.md`).

## Health checks

Health endpoints do not write to the database. They are safe for frequent
monitoring (for example every 30–60 seconds from Uptime Kuma):

| Endpoint            | Purpose         | Dependencies checked | Status codes |
| ------------------- | --------------- | -------------------- | ------------ |
| `GET /health`       | Readiness alias | PostgreSQL, Redis    | 200 / 503    |
| `GET /health/ready` | Readiness       | PostgreSQL, Redis    | 200 / 503    |
| `GET /health/live`  | Liveness        | None                 | 200          |

Readiness checks run `SELECT 1` against PostgreSQL and `PING` against Redis in
parallel with a 2-second timeout. Response example:

```json
{
  "status": "UP",
  "timestamp": 1793725003657,
  "environment": "production",
  "checkedAt": "2026-01-08T10:00:00.000Z",
  "uptimeSeconds": 123.456,
  "checks": {
    "postgres": { "status": "UP", "latencyMs": 2 },
    "redis": { "status": "UP", "latencyMs": 1 }
  }
}
```

For Uptime Kuma, monitor `GET /health` (or `/health/ready`) with HTTP(s) and
accept status code `200`. Use `GET /health/live` as a separate monitor if you
want to distinguish "API process down" from "database/Redis unavailable".

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests (requires PostgreSQL test DB + Redis, see `.env.test`)
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
