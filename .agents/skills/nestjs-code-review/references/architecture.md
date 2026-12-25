# Architecture and runtime
## Modules / DI
- Thin controllers; business logic in services; services do not depend on `Request`/`Response`.
- Declare a provider once and export it; redeclaring creates extra instances.
- `forwardRef` usually signals a cycle worth breaking.
- `Scope.REQUEST` propagates to dependents and costs performance.
- No per-request state in singletons.
- `@Res()` without `passthrough: true` disables Nest's standard response handling.

## Errors and async
- A missing `await` (floating promise), especially inside `try/catch`, lets errors escape.
- Do not swallow errors or leak internals to clients. Keep `cause` when wrapping.
- `forEach(async ...)` does not wait.
- Listeners, cron jobs and queue consumers bypass HTTP exception filters: handle errors there.
- Cron runs on every instance: lock it. Retried jobs must be idempotent.

## Config and operations
- Use `ConfigService` and validate env at startup.
- Outbound HTTP calls need timeouts.
- Call `enableShutdownHooks()` if shutdown relies on lifecycle hooks.
- Log with `Logger`, with context and no sensitive data.
