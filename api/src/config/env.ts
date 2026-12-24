import { config } from 'dotenv'
import { resolve } from 'node:path'

const nodeEnv = process.env.NODE_ENV ?? 'development'
console.log(`Loading environment variables from .env.${nodeEnv}`)

config({
  path: resolve(process.cwd(), `.env.${nodeEnv}`),
  override: false,
})
