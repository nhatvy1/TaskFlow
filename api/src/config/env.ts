import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { config } from 'dotenv'

const nodeEnv = process.env.NODE_ENV ?? 'development'
const envPath = resolve(process.cwd(), `.env.${nodeEnv}`)

if (existsSync(envPath)) {
  config({
    path: envPath,
    override: false,
    quiet: true,
  })
}

const PLACEHOLDER_SECRET_PATTERN =
  /replace|placeholder|change[-_ ]?me|your[-_ ]|example|test[-_ ]?only|dev[-_ ]?only|secret-at-least/i

export function validateRuntimeEnvironment(
  env: NodeJS.ProcessEnv = process.env,
): void {
  if ((env.NODE_ENV ?? 'development') !== 'production') {
    return
  }

  const jwtSecret = env.JWT_SECRET?.trim()

  if (!jwtSecret) {
    throw new Error('JWT_SECRET is required in production')
  }

  if (jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production')
  }

  if (PLACEHOLDER_SECRET_PATTERN.test(jwtSecret)) {
    throw new Error('JWT_SECRET must not use a placeholder value in production')
  }

  if (!env.DB_USERNAME || !env.DB_NAME) {
    throw new Error('DB_USERNAME and DB_NAME are required in production')
  }
}
