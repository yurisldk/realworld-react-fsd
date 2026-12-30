# Mock Lifetime

- Keep the code whose behavior is being asserted real. Mocking its own result only tests the mock.
- Prefer fresh mocks injected per test over mutable module-wide mocks.
- Note that `src/shared/lib/test/setup.ts` calls `jest.clearAllMocks()`, which clears call history only - it does **not** reset `mockImplementation` or queued `mockResolvedValueOnce` responses. Call `mockReset()` in `beforeEach` whenever an implementation or `Once` queue can leak across tests.
- Restore `jest.spyOn(...)` replacements (`mockRestore()`), `localStorage` state (`window.localStorage.clear()`), `queryClient.clear()`, and fake timers (`jest.useRealTimers()`) in `afterEach`.
- When using MSW (`msw/node`), call `server.resetHandlers()` in `afterEach` and `server.close()` in `afterAll`; configure `onUnhandledRequest: 'error'` so unexpected requests fail loudly.
- Use `mockResolvedValueOnce` only for intentionally ordered calls (retry, pagination). For independent endpoints, match by URL/method rather than incidental call order.
- Suppress expected console errors only locally around the triggering step and restore the spy immediately; never silence unrelated errors globally.
