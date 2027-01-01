# Code Review Rules

The source of truth is [agreement.md](../../references/agreement.md). This file defines rule IDs and evidence thresholds for changed lines; untouched pre-existing code is never a finding.

## Architecture & Imports

- `ARCH-01` (1.1, 1.2): upward layer import (`shared -> pages/app`, `pages -> app`), cross-page import (`pages/<A> -> pages/<B>`), or circular dependency. Blocker if enforced by `depcruise` or introduces coupling across vertical slices.
- `ARCH-02` (1.4): page-local logic prematurely moved into `src/shared` without real cross-page reuse, or duplicated shared primitives that belong at the narrowest shared boundary.
- `STRUCT-01` (1.3): page slice files do not follow the established vertical layout (`*.route.ts`, `*.loader.ts`, `*.ui.tsx`, `*.state.ts`, `*.paths.ts`, `actions/*.action.ts`) or create empty boilerplate files.
- `IMPORT-01` (1.5): broken alias usage (`~app/*`, `~pages/*`, `~shared/*`) or `import/order` violation confirmed by ESLint.

## Routing, Data & API Contracts

- `ROUTE-01` (2.1): eager top-level imports of page UI/loader/action in `browser-router.tsx` or `*.route.ts` instead of `route.lazy`, or missing `satisfies RouteObject`.
- `ROUTE-02` (2.2): auth guard or user restoration implemented via ad-hoc component effects/redirects instead of React Router middleware and `userContext`.
- `DATA-01` (2.3): loader drops `request.signal`, blocks navigation unnecessarily when deferred `<Suspense>`/`<Await>` is expected, or omits an `errorElement` (`<AsyncErrorCard>`).
- `DATA-02` (2.4): list/filter/pagination state duplicated in component state instead of URL search params normalized via `zod/mini` and canonicalized in the loader.
- `DATA-03` (2.5): mutation bypasses React Router actions/fetchers or duplicates optimistic state in `useState` instead of deriving it from `fetcher.formData`.
- `API-01` (2.6, 2.7): route action sends unvalidated `formData` to the API, bypasses `validateSchema`/`ActionResult`, or swallows errors instead of routing through `handleApiError` (risking stale token/cache on 401).
- `API-02` (3.1, 3.2): manual edit inside `src/shared/api/generated/**` or hand-rolled types/fetch wrappers duplicating OpenAPI-generated endpoints instead of updating `openapi.yaml` and running `yarn orval`.
- `API-03` (3.3): ad-hoc `fetch(...)`, direct `localStorage` token access, or hardcoded API URLs outside `src/shared/api/auth-fetch.ts` and `auth-storage.ts`.

## React, UI & Accessibility

- `REACT-01` (4.1): new class component without a framework requirement (such as `componentDidCatch`).
- `REACT-02` (4.2): dense compound conditions or non-trivial computed expressions inline in JSX where a named variable makes domain intent clearer.
- `REACT-03` (4.3): broken hook dependencies, stale closures, memoization defeated by recreated props, or redundant wrapper lambdas `(e) => onClick(e)`. Never demand memoization mechanically.
- `A11Y-01` (4.4): non-semantic clickable `div`/`span` instead of `<button>`/`<a>`, missing accessible name on icon-only controls, or broken keyboard/form semantics.

## TypeScript, Naming & Functional Purity

- `TS-01` (5.1, 5.2): `any`, `as unknown as T`, `@ts-ignore`, or `@ts-expect-error` hiding a real type mismatch. Severity scales with boundary risk.
- `TS-02` (5.3): `value: T | undefined` on object fields/params where `value?: T` is clearer, or default fallback using `||` that clobbers valid falsy values (`0`, `false`, `''`).
- `NAME-01` (5.4, 5.5): misleading or cryptic domain names, redundant `Array`/`Object` suffixes, non-verb function names, booleans without `is`/`has`/`can`/`should` (exempt: third-party/API fields), empty interfaces, or deeply nested destructuring.
- `FP-01` (5.6): mutation of caller-owned objects, arrays (`sort`, `reverse`, `splice`, `push`), or `URLSearchParams` inside pure helpers/parsers/selectors.

## Comments, Constants & Tests

- `DOC-01` (6.1, 6.2, 6.4): non-English code/comments, noisy comments restating obvious code, or context-free `TODO`.
- `CONST-01` (6.3): repeated magic literals or behavior-controlling numbers left inline instead of extracted to a local `UPPER_SNAKE_CASE` constant.
- `TEST-01` (7.1, 7.2): non-trivial new behavior, state/URL parsing, middleware, action validation, or bug fix shipped without focused tests. Name the exact uncovered scenario.
- `TEST-02` (7.3): brittle test asserting private implementation details, incidental CSS classes, or leaking mocks/timers/storage across tests.

## RealWorld Spec Compliance

- `SPEC-01` (8.1): `openapi.yaml` or API usage drifts from `realworld-apps/realworld` (`specs/api/openapi.yml`) or introduces incompatible Conduit Minimal CSS v4 changes in `src/app/main.css`.
- `SPEC-02` (8.2): breaks Conduit invariants - hides avatar on `null`/`""` instead of `UserAvatar` (`/default-avatar.svg`), renames `jwtToken`, renders unsanitized HTML/Markdown or pulls Markdown libs into the `main` entrypoint, regresses canonical redirects/routes (`/profile/:username/favorites`, clean `/`), or crashes form/session failures into `RootErrorBoundary`.
- `SPEC-03` (8.3): introduces explicitly rejected certification workarounds (`window.__conduit_debug__`, legacy Ionicons v2 CSS) or rewrites the agreed URL query-parameter model without explicit approval.
