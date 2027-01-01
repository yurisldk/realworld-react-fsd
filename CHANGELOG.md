# Versions

## 3.0.0 (2027-01-02)

### ⚠️ Breaking Changes

- Aligned `openapi.yaml` and Orval-generated client/schemas with the official `realworld-apps/realworld` v3 API contract (nullable `bio`/`image`, `201` comments, `401` login, `409` conflict, `404` responses, `format: email`, optional `limit`/`offset`)
- Renamed auth token storage key in `localStorage` from `realworld-auth-token` to `jwtToken`
- Updated canonical Conduit redirects (login, register, and logout to `/`; Settings update to `/profile/:username`), omitted default `limit`/`offset` from `/` and `/profile/:username`, and added `/profile/:username/favorites`
- Upgraded the frontend toolchain to Rspack 2, Vitest 5, and React Router 8

### 🚀 Features

- Added sanitized Markdown rendering (`marked` + `dompurify`) isolated in the lazy `ArticlePage` chunk with styled blockquotes and code blocks
- Added official `default-avatar.svg` and shared `UserAvatar` fallback component across all avatar slots for `null`/empty or broken image URLs
- Replaced the editor tag input with interactive tag pills (add on `Enter`, remove on click, send `tagList: []` when cleared)
- Aligned Conduit UI details (`noValidate` forms with inline `.error-messages`, `type="text"` image input and single submit button on Settings, `.empty-feed-message`, `Favorite Article`/`Unfavorite Article`, Follow button styles, footer attribution, centered button and navbar icons)
- Documented `realworld-apps/realworld` as source of truth and explicit deviations in `AGENTS.md`, `.agents/references/agreement.md`, and code-review rules (`SPEC-01`..`SPEC-03`)

### 🐛 Bug Fixes

- Hardened `apiFetch`, `loadUserMiddleware`, and `handleApiError`: reject malformed JSON and unexpected `204`/`null` responses, clear token on `4xx` user fetch while preserving token with `Retry session` on `5xx`/network failures, and surface `400`/`401`/`403`/`404`/`409`/`422`/`5xx`/network form errors inline instead of crashing to `RootErrorBoundary`
- Disabled Rspack 2 `lazyCompilation` in dev mode to prevent interrupted React Router lazy route and action loads
- Hardened GitHub Actions permissions, configured Dependabot groups, and resolved all transitive security alerts (`orval/js-yaml` and dependencies)

## 2.2.0 (2026-12-31)

### 🚀 Features

- Added Playwright E2E smoke suite (`yarn test:e2e`) covering critical user flows with API data factories
- Added behavioral Jest + Testing Library + MSW 2 tests across pages, auth middleware, and shared utilities
- Simplified local onboarding (`docker compose up -d`, built-in dev/Docker defaults, `.env.example`) and added multi-arch (`linux/amd64`, `linux/arm64`) Docker builds with draft GitHub releases
- Added `AGENTS.md` + `.agents/` skills, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, GitHub issue/PR templates, and `commitlint` + broadened `lint-staged` hooks

### ⚡ Performance

- Moved `zod` vendor code into async chunks to keep the main entrypoint under the Webpack performance budget
- Removed unused media assets, SVG loader config, and legacy v1 leftovers

### 🐛 Bug Fixes

- Aligned `GenericErrorModel` and `403` responses in `openapi.yaml` with the standardized backend error contract
- Hardened forms, error recovery, mutation handling, and `auth-fetch` URL port handling
- Migrated deprecated TanStack Query `ensureQueryData` / `fetchQuery` calls to `queryClient.query` and enforced LF line endings with Windows-safe Jest config

## 2.1.0 (2026-05-25)

### 🚀 Features

- Adopted the current official RealWorld Conduit theme stylesheet
- Updated typography integration for the new `Lora` and `Source Sans Pro` font contract
- Added React root layout adaptation for correct sticky footer behavior

### ⚡ Performance

- Reduced global stylesheet size by replacing the bundled Bootstrap-based stylesheet
- Added production CSS minification
- Configured browser targets and updated Browserslist data
- Added a webpack performance budget aligned with the current initial bundle

## 2.0.0 (2026-04-25)

### 🚀 Features

- Upgraded the application stack to React 19, React Router 7, TanStack Query 5, and Zod 4
- Moved the active application structure to page-scoped route modules from the previous multi-layer FSD tree
- Adopted React Router loaders and actions for page data loading and mutations
- Added an OpenAPI, Orval, and Zod-based generated API workflow
- Moved Docker and nginx deployment files to the project root

### ⚠️ Breaking Changes

- Removed the previous Cypress setup from the active project structure
- Removed the previous `ops/deploy/demo` setup from the active project structure

## 1.2.1 (2025-06-29)

### 🐛 Bug Fixes

- Improved error handling in `BubbleError` function

## 1.2.0 (2025-06-29)

### 🚀 Features

- Added Cypress end-to-end testing framework with comprehensive user flow tests
- Introduced data-test attributes for improved testability
- Enabled strict null checks in TypeScript configuration for better type safety
- Refactored environment variable management for clarity and multi-env support
- Enhanced test support and coverage across UI components

### 🐛 Bug Fixes

- Fixed Docker login action to use GHCR_PAT instead of GITHUB_TOKEN
- Minor CI/CD and workflow improvements

## 1.1.1 (2025-06-15)

### 🐛 Bug Fixes

- Fixed missing GHCR authentication in release pipeline

## 1.1.0 (2025-06-15)

### 🚀 Features

- Integrated initial demo environment configuration
- Enhanced CI/CD workflows and GitHub Actions
- Optimized Husky pre-push hook performance
- Added environment variable support across application layers
- Fixed JSX runtime default import issue

## 1.0.0 (2025-06-08)

### 🚀 Features

- Complete CI/CD pipeline setup for automated builds and deployments
- Integrated Git hooks and automatic code formatting workflows
- Implemented lazy loading for pages and components
- Added ErrorBoundary and UI components for error handling and display
- Developed core UI components including buttons, spinners, and error pages
- Backend integration with API support for authentication and user profiles
- Incorporated React Query, Redux, React Hook Form, and Zod for state management and validation
- Full article management: creation, deletion, updating, favorites, and pagination
- Added unit and integration tests for critical components and APIs
- Integrated React Router for application navigation
- Utilized modern tech stack: React 18, TypeScript, Webpack, Jest, ESLint, and Prettier
