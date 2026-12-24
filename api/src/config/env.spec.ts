import { validateRuntimeEnvironment } from './env'

describe('validateRuntimeEnvironment', () => {
  const strongSecret =
    'b7f2c9e14a6d48f0b3c1e9a7d5f2468c1e3b5a7d9f0c2e4a6b8d0f2c4e6a8b0d'

  it('does nothing outside production', () => {
    expect(() =>
      validateRuntimeEnvironment({
        NODE_ENV: 'development',
        JWT_SECRET: 'short',
      }),
    ).not.toThrow()

    expect(() =>
      validateRuntimeEnvironment({
        NODE_ENV: 'test',
      }),
    ).not.toThrow()
  })

  it('rejects missing production JWT_SECRET', () => {
    expect(() =>
      validateRuntimeEnvironment({
        NODE_ENV: 'production',
        DB_USERNAME: 'app',
        DB_NAME: 'taskflow_prod',
      }),
    ).toThrow('JWT_SECRET is required in production')
  })

  it('rejects short production JWT_SECRET', () => {
    expect(() =>
      validateRuntimeEnvironment({
        NODE_ENV: 'production',
        JWT_SECRET: 'too-short',
        DB_USERNAME: 'app',
        DB_NAME: 'taskflow_prod',
      }),
    ).toThrow('at least 32 characters')
  })

  it('rejects placeholder production JWT_SECRET', () => {
    expect(() =>
      validateRuntimeEnvironment({
        NODE_ENV: 'production',
        JWT_SECRET: 'replace-with-a-long-random-secret-value-here',
        DB_USERNAME: 'app',
        DB_NAME: 'taskflow_prod',
      }),
    ).toThrow('placeholder')
  })

  it('accepts a strong production configuration', () => {
    expect(() =>
      validateRuntimeEnvironment({
        NODE_ENV: 'production',
        JWT_SECRET: strongSecret,
        DB_USERNAME: 'app',
        DB_NAME: 'taskflow_prod',
      }),
    ).not.toThrow()
  })

  it('requires DB identifiers in production', () => {
    expect(() =>
      validateRuntimeEnvironment({
        NODE_ENV: 'production',
        JWT_SECRET: strongSecret,
        DB_USERNAME: 'app',
      }),
    ).toThrow('DB_USERNAME and DB_NAME are required in production')
  })
})
