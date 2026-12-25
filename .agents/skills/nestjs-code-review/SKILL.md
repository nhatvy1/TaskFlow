---
name: nestjs-code-review
description: Review NestJS code (controllers, services, modules, DTOs, guards, interceptors, TypeORM/Prisma repositories, tests). Use this skill whenever the user wants to review, check, audit or debug a NestJS PR, diff or file, or asks "is this code OK?" or "anything wrong here?", even without saying "review".
---

# NestJS code review

Goal: find real, harmful problems first; style comments come last.

## Process
1. Set the scope: diff/PR or files. For a diff, examine only the changes and the code they affect.
2. Read the context: `package.json` (Nest version, ORM, auth libraries), `main.ts`, `app.module.ts`, global pipes, guards, filters and interceptors. Many apparent omissions are handled globally.
3. Trace the request: route → guard → pipe/DTO → controller → service → DB → response.
4. Read the reference files that match the code:
   - `references/security.md`: controllers, DTOs, auth, input, responses
   - `references/database.md`: repositories, queries, transactions
   - `references/architecture.md`: modules, DI, errors, config, async
   - `references/testing.md`: spec/e2e files, or a PR lacking tests
5. Verify before reporting: state the input or situation that triggers the problem. If unsure, ask it as a question. Where possible, run `tsc --noEmit`, lint and tests.

## Severity
- **Blocker**: data exposure, authorization bypass, data loss or corruption, crash.
- **Major**: edge-case bug, race condition, N+1 on a hot path, missing tests for important logic.
- **Minor**: maintainability, naming, duplication.
- **Nit**: optional. Skip anything the linter or formatter handles.

## Output format
Reply in the user's language.

```
## Verdict
Approve | Approve with comments | Changes required: 1-2 sentences why.

## Findings (by severity)
### [Blocker] Short title — path/file.ts:42
Problem: ...
Trigger: ...
Fix: (short code snippet)

## Questions for the author
## Not verified
```

Omit empty sections. Never invent line numbers. If there are no problems, say so instead of padding. Follow the project's existing conventions rather than imposing a new architecture.
