# Security
## Authorization
- Is each new route guarded (globally via `APP_GUARD` or with `@UseGuards`)? Is `@Public()` intentional?
- IDOR: queries by a client-supplied `id` must be scoped to the current user/tenant.
- Guard order: authentication before authorization.
- Take `userId`, `role`, `tenantId` from the token, not from body or query.

## Validation
- Does `ValidationPipe` use `whitelist`, `forbidNonWhitelisted`, `transform`? Without whitelist, mass assignment is likely.
- Bodies must be DTO classes; interfaces, types and `any` are not validated.
- Nested objects need `@ValidateNested()` and `@Type()`; arrays need `{ each: true }`.
- `enableImplicitConversion` turns the string "false" into `true`.
- Use `ParseIntPipe`/`ParseUUIDPipe` for numeric/UUID params.
- Pagination limits need `@Max()`.

## Output and infrastructure
- Never return entities carrying password hashes or tokens. `@Exclude()` works only with `ClassSerializerInterceptor` and class instances.
- Parameterize raw queries; allowlist sort column names.
- No hardcoded or logged secrets. JWTs must expire.
- Rate-limit login/OTP endpoints; configure trust proxy behind a proxy.
- No any-origin CORS with credentials. Limit upload size and type.
