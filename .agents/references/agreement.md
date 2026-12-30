# Frontend Code & Architecture Agreement

Project conventions for `realworld-react-fsd`. Review rules in `.agents/skills/code-review/references/rules.md` reference the numbered items below.

## 1. Architecture & Page-Scoped Structure

- 1.1 Three layers only: `src/app`, `src/pages/*`, `src/shared/*`. Direction is strictly `app -> pages -> shared`.
- 1.2 `src/shared` must not depend on `src/pages` or `src/app`. A page slice `src/pages/<page>` must not depend on `src/app` or another `src/pages/<other>`. No circular dependencies.
- 1.3 Organize each page as a cohesive vertical slice; create only files that have content:

```text
src/pages/<page>/
  <page>.route.ts         RouteObject with lazy imports and middleware
  <page>.loader.ts        React Router loader backed by queryClient
  <page>.ui.tsx           Page UI and page-local components
  <page>.state.ts         URL search params schema (zod/mini) and link builders
  <page>.paths.ts         Child route paths and URL builders
  <page>.module.css       Optional local styles
  actions/
    <action>.action.ts    Route action handler
```

- 1.4 Keep page-specific helpers and UI inside the page slice. Promote code to `src/shared` only when multiple pages genuinely reuse it.
- 1.5 Use path aliases (`~app/*`, `~pages/*`, `~shared/*`) for cross-layer imports and relative paths within the same slice or module. Follow ESLint `import/order`.

## 2. Routing, Data Loading & Mutations

- 2.1 Define root composition in `src/app/browser-router.tsx` and expose each page as a `RouteObject` (`satisfies RouteObject`) with `lazy` loading for components, loaders, and actions.
- 2.2 Handle authentication via React Router middleware and context (`loadUserMiddleware`, `requireAuthMiddleware`, `redirectIfAuthenticatedMiddleware`, `userContext`) rather than ad-hoc redirects inside components.
- 2.3 In loaders, pass `request.signal` to API calls and return unawaited `queryClient.fetchQuery(...)` promises for deferred page content consumed by `<Suspense>`, `<Await>`, and `<AsyncErrorCard>`.
- 2.4 Keep list/filter/pagination state in URL search params. Parse and sanitize with `zod/mini` + `zod.catch(...)`, and canonicalize invalid/missing query strings with `throw replace(...)` in the loader.
- 2.5 Implement mutations as React Router actions (or child resource routes for inline actions like favorite/follow/comments). Drive optimistic UI from keyed `useFetcher({ key })` and `fetcher.formData`, not duplicated local state.
- 2.6 Validate `formData` in actions with `validateSchema(...)` before calling API endpoints. Return `ActionResult<T>` (`{ ok: true, ... }` or `{ ok: false, errors }`) or a `Response` / `redirect(...)`.
- 2.7 Route API failures through `handleApiError(error)` so 401 clears token and user cache and bubbles to `RootErrorBoundary`, while 422/403 returns structured field errors for `<ErrorMessages />`.

## 3. Generated API Layer

- 3.1 `openapi.yaml` is the source of truth for API types, fetch functions, query options, `zod/mini` schemas, and MSW handlers generated via Orval.
- 3.2 Never edit files inside `src/shared/api/generated/**` manually; regenerate with `yarn generate`.
- 3.3 Keep transport concerns (base URL normalization from `__API_URL__`, `Authorization: Token <jwt>` header injection, body parsing, `ApiTransportError` creation) centralized in `src/shared/api/auth-fetch.ts`.

## 4. React & UI

- 4.1 Use functional components and hooks only. Class components are allowed only when React requires one (for example, `componentDidCatch`).
- 4.2 Keep JSX readable: hoist compound conditions (`a && b`, `a || b`) or computed JSX prop values into named variables when they improve clarity or represent domain states.
- 4.3 Use `useMemo`, `useCallback`, and `React.memo` only for a concrete computation cost or referential stability requirement. Avoid needless forwarding wrappers such as `(e) => onClick(e)`.
- 4.4 Prefer semantic HTML elements (`button`, `nav`, `a`, `form`, `ul`) and accessible names (`aria-label`, `aria-current`, proper labels). Use ARIA only when native semantics are insufficient.
- 4.5 Use the Conduit theme classes from `src/app/main.css` for standard layout/controls and CSS Modules (`*.module.css`) for isolated custom styles.

## 5. TypeScript & Naming

- 5.1 No `any`, no broad double casts (`as unknown as T`), and no `@ts-ignore` / `@ts-expect-error` to silence real type errors.
- 5.2 Prefer concrete or generated types (or `unknown` with narrowing). Use `satisfies` where it preserves inference.
- 5.3 Prefer optional properties `value?: T` over `value: T | undefined` for object fields and parameters. Handle defaults where read (`= DEFAULT` or `??`), preserving valid falsy values (`0`, `false`, `''`).
- 5.4 Use descriptive domain names in English:
  - Variables and props: noun phrases, no technical suffixes (`articles`, not `articlesArray`).
  - Functions: verb-first (`parseHomeSearchParams`, `getErrorMessage`).
  - Booleans: `is`, `has`, `can`, `should` prefixes (`isFavorited`, `isSubmitting`).
  - Constants: `UPPER_SNAKE_CASE` for module-level constants (`DEFAULT_LIMIT`, `TOKEN_STORAGE_KEY`); `camelCase` for local intermediate variables.
- 5.5 Avoid deeply nested destructuring and empty interfaces.
- 5.6 Keep transformation, parsing, validation, and URL-building functions pure. Never mutate input objects, arrays, or `URLSearchParams` passed by callers.

## 6. Comments & Constants

- 6.1 Write code, comments, commit messages, and documentation in English.
- 6.2 Add comments only when they explain **why** (non-obvious invariants, API quirks, workarounds, performance constraints). Do not add comments that merely restate self-evident code.
- 6.3 Extract repeated or behavior-controlling literals into local constants. Do not extract one-off obvious strings or promote local constants globally without real reuse.
- 6.4 Any `TODO` comment must explain the missing context or condition for removal.

## 7. Testing

- 7.1 Follow `.agents/skills/testing/SKILL.md` for all new or updated tests.
- 7.2 Cover non-trivial pure logic (state/URL parsers, validators, error handlers), auth middleware, and critical user/action flows with focused behavioral tests. Do not write tests solely for coverage numbers or behavior-free wiring.
- 7.3 Prefer Testing Library semantic queries (`getByRole`, `getByLabelText`, `getByPlaceholderText`, `getByText`). Use `data-test` / `data-testid` only when semantic queries are unavailable or ambiguous.
