# Testing
- New logic has tests for error and edge branches, not only the happy path.
- Assert results and behavior, not just `toBeDefined()` or "mock was called".
- Unit tests use `Test.createTestingModule` and mock at I/O boundaries.
- E2E tests apply the same global pipes and filters as `main.ts`, or validation goes untested.
- Cover 401/403 and access to another user's resources.
- Close the app (`await app.close()`); no dependence on test order or real time.
