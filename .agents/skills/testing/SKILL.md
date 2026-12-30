---
name: testing
description: Writes focused React, React Router, and TypeScript tests in realworld-react-fsd using Jest, Testing Library, user-event, and MSW. Use when adding tests or new scenarios during feature work or bug fixes. Do not use for review-only requests or unsolicited rewrites of unrelated tests.
---

# Frontend Testing Standard

Write focused, independent tests whose setup and assertions explain the behavior being protected. Value and regression resistance matter more than coverage percentages.

## Scope and Compatibility

- Read the module under test before choosing scenarios.
- Do not rewrite, relocate, or normalize unrelated existing tests merely to match style.
- Do not change production APIs, dependencies, or global Jest config solely to make a test easier. Explain first if a testability change is genuinely needed.
- Observed project baseline: React 19, TypeScript 5.9 (`strict: true`), Jest 29 (`@jest/globals`), `jest-fixed-jsdom`, `@testing-library/react` 16, `@testing-library/user-event` 14, `@testing-library/jest-dom` 6, React Router 7, TanStack Query 5, MSW 2 (`src/shared/lib/test/msw-server.ts`). Recheck `package.json` if dependencies change.
- Global test setup in `src/shared/lib/test/setup.ts` loads `@testing-library/jest-dom/jest-globals`, bridges `HTMLFormElement` for `FormData` under `jest-fixed-jsdom` so React Router `<Form>` works in Jest, and runs `jest.clearAllMocks()` and `cleanup()` in `afterEach`.

## Choose the Boundary

Pick the smallest layer that meaningfully verifies the behavior. Do not mechanically test every layer or behavior-free wiring.

| Test subject                       | Observable contract                                                 | Typical substitution                           |
| ---------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------- |
| Pure utility / state parser        | Inputs, outputs, immutability, defaults, and boundaries             | None                                           |
| API helper / error handler         | Request headers/URL, response parsing, 401/422/403 behavior         | `fetch` or MSW                                 |
| Route middleware / loader / action | Redirects, context population, Zod validation errors, cache updates | API transport / MSW, fresh `QueryClient`       |
| Stateful hook                      | Returned values, state transitions, timers/effects, cleanup         | Fake timers or external boundary               |
| Component / page flow              | User interaction, rendered output, optimistic UI, navigation        | MSW or `createMemoryRouter` with action/loader |

Read only the relevant example before writing:

- Pure utilities, URL parsers, and table-driven rules: [references/utility.md](references/utility.md).
- Hooks, timers, and async state transitions: [references/hook.md](references/hook.md).
- UI interactions, React Router flows, and MSW: [references/component.md](references/component.md).

## Structure and Test Data

- Place tests next to the module (`<subject>.test.ts` / `.test.tsx` or local `__tests__/`). Use `.tsx` only when the test renders JSX.
- Explicitly import Jest globals (`describe`, `expect`, `it`, `jest`, `beforeEach`, `afterEach`) from `@jest/globals`.
- Name `describe` after the subject and `it` after condition and expected outcome.
- Separate setup, action, and assertion with blank lines. Keep scenario-defining values inline.
- One test covers one coherent scenario. Use `it.each` only when data and expected output vary across the same workflow.
- Put substantial reusable fixtures in a local typed factory (returning fresh objects and arrays per call). Use deterministic values; avoid uncontrolled `Date.now()` or `Math.random()`.
- Prefer concrete or generated types and `satisfies`. Never use `any`, `as never`, or broad double casts to silence fixture errors.
- Define expected values independently; do not compute expectations by calling the function under test.

## Mock Lifetime

Keep the behavior under test real. Before sharing mocks, spying on globals (`fetch`, `localStorage`), or using fake timers, read [references/mock-lifetime.md](references/mock-lifetime.md).

## Assertions and Async Behavior

- Assert observable behavior (return values, DOM output, redirects, HTTP requests), not private implementation details or CSS class internals.
- Prefer semantic queries: `screen.getByRole` with an accessible name, `getByLabelText`, `getByPlaceholderText`, `getByText`. Use `data-test` / `data-testid` only when semantic queries are unavailable or ambiguous.
- Use `getBy` for present elements, `findBy` for async appearance, `queryBy` for absence, and `waitFor` for async assertions. Ensure the async work settled before asserting absence.
- Use `const user = userEvent.setup()` and awaited user interactions; keep interactions outside `waitFor`.
- Test async races with controlled promises and explicit resolution order. Use fake timers only for time-dependent behavior, and restore them in `afterEach`. No arbitrary sleeps.

## Completion Check

Before reporting new tests complete:

1. Observe each new test fail first (against the unfixed bug or a temporarily broken expectation), then observe it pass.
2. Confirm the test owns its setup and cleanup, leaves no pending timers or unhandled rejections, and does not depend on test order.
3. Run the targeted test file with `yarn test --no-coverage <path>`.
4. Report the exact command run and any behavior intentionally left uncovered.
