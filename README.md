# RealWorld Frontend (React / Page-Scoped FSD)

A modern implementation of the [RealWorld](https://github.com/gothinkster/realworld) Conduit app built with React 19, TypeScript, React Router 7, TanStack Query 5, and Zod 4 using a page-scoped Feature-Sliced Design (FSD) structure.

![RealWorld example app](./docs/assets/logo.gif)

## Quick Start

Both the frontend (`http://localhost:30401`) and backend (`http://localhost:30400/api`) can run locally or in Docker in any combination.

Requires Node.js 22+, Yarn, and Docker with Docker Compose. On macOS, use [Docker Desktop](https://www.docker.com/products/docker-desktop/) or [Colima](https://github.com/abiosoft/colima) (start it first):

```bash
colima start --cpu 2 --memory 2
```

### 1. Start the backend (`http://localhost:30400/api`)

- **Container (recommended — no need to clone the backend repo):**

```bash
docker compose up -d
```

- **Local backend:** start it from [node-express-realworld-example-app](https://github.com/yurisldk/node-express-realworld-example-app) (`docker compose up -d --build` in Docker, or `docker compose up -d db && yarn install && yarn db:migrate && yarn dev` on host).

### 2. Start the frontend (`http://localhost:30401`)

- **Local dev server (recommended for development):**

```bash
yarn install
yarn dev
```

`yarn install` automatically generates the API client and Zod schemas from `openapi.yaml`.

- **Container (production Nginx build):**

```bash
docker build -t realworld-frontend .
docker run --rm -p 30401:80 realworld-frontend
```

Or run the prebuilt image directly:

```bash
docker run --rm -p 30401:80 ghcr.io/yurisldk/realworld:latest
```

### Notes & Cleanup

- Optional: copy `.env.example` to `.env` only if you want to override `API_URL` or `PORT`.
- Demo accounts (when seeded, password for all: `test-password`): `maxuser@example.com`, `noimageuser@example.com`, `nobiouser@example.com`, `minuser@example.com`.
- Stop containers: `docker compose down` (and `colima stop` on macOS if using Colima).

![App preview](./docs/assets/preview.gif)

## Tech Stack

- **React 19**, **TypeScript 5.9**, **Webpack 5**
- **React Router 7** (lazy routes, middleware, loaders, actions, `useFetcher`)
- **TanStack Query 5**, **Zod 4** (`zod/mini`), **Orval 8** (OpenAPI codegen)
- **Jest**, **Testing Library**, **MSW 2**, **Playwright**
- **ESLint 9**, **Prettier**, **Dependency Cruiser**, **Husky**

## Project Structure & Architecture

The codebase uses a three-layer page-scoped FSD structure with strict one-way dependencies (`app -> pages -> shared`), enforced by `dependency-cruiser`:

- `src/app/` — application shell, root router (`browser-router.tsx`), layout, providers, root error boundary
- `src/pages/` — isolated vertical route slices (`*.route.ts`, loaders, actions, page UI)
- `src/shared/` — API client, Orval-generated schemas/endpoints (`src/shared/api/generated`, git-ignored), router helpers, shared UI
- `e2e/` — Playwright smoke suite covering critical user flows
- `docker/` — Nginx SPA config (`nginx.conf`)
- `openapi.yaml` — OpenAPI contract used by Orval

Key runtime patterns: lazy-loaded route modules, React Query-backed route loaders, declarative route actions with Zod validation before API calls, route auth middleware, fetcher-driven optimistic UI for follow/favorite, and a dedicated root error boundary.

### Dependency Graph

![Dependency Graph](./docs/assets/dependency-graph.svg)

### Production Bundle Breakdown

Production builds enforce a `400 KiB` initial entrypoint budget (`0` warnings) by code-splitting routes and moving `zod` to async chunks:

| Chunk                           | Role                          |           Raw |          Gzip |
| ------------------------------- | ----------------------------- | ------------: | ------------: |
| `react-vendor`                  | React + ReactDOM (initial)    |     208.8 KiB |      65.1 KiB |
| `router-vendor`                 | React Router (initial)        |      92.4 KiB |      29.8 KiB |
| `tanstack-vendor`               | TanStack Query (initial)      |      24.6 KiB |       7.2 KiB |
| `css/main`                      | Base styles (initial)         |      19.2 KiB |       4.2 KiB |
| `main` + `runtime` + shared     | App shell & runtime (initial) |      27.1 KiB |      10.4 KiB |
| **Initial entrypoint (`main`)** | **Loaded on first paint**     | **372.1 KiB** | **116.7 KiB** |
| `zod-vendor`                    | Schema validation (async)     |      21.2 KiB |       6.7 KiB |
| Lazy route chunks               | Page modules loaded on demand |       ~68 KiB |       ~28 KiB |

Run `yarn analyze` to inspect the interactive Webpack Bundle Analyzer treemap locally.

## Testing

- **Unit & integration tests** (Jest + Testing Library + MSW 2):

```bash
yarn test
```

- **E2E smoke tests** (Playwright against a running backend on `http://localhost:30400`):

```bash
yarn test:e2e
```

To run Playwright against an already-running frontend container instead of starting the dev server:

```bash
E2E_BASE_URL=http://localhost:30401 yarn test:e2e
```

- **Full validation** (Prettier, ESLint, architecture boundaries, TypeScript, unit/integration tests):

```bash
yarn validate
```

## Scripts

| Script               | Description                                                             |
| -------------------- | ----------------------------------------------------------------------- |
| `yarn dev`           | Start Webpack Dev Server (`http://localhost:30401`)                     |
| `yarn build`         | Build production bundle to `build/`                                     |
| `yarn analyze`       | Build production bundle with interactive Bundle Analyzer                |
| `yarn test`          | Run Jest unit and integration tests                                     |
| `yarn test:coverage` | Run Jest tests with coverage report                                     |
| `yarn test:e2e`      | Run Playwright smoke suite against a running backend                    |
| `yarn typecheck`     | Run TypeScript type checking (`tsc --noEmit`)                           |
| `yarn lint`          | Check ESLint rules across the repository (zero warnings)                |
| `yarn lint:fix`      | Auto-fix ESLint issues across the repository                            |
| `yarn lint:deps`     | Check FSD layer boundaries and cycles (`dependency-cruiser`)            |
| `yarn format:check`  | Check Prettier formatting                                               |
| `yarn format`        | Format repository with Prettier                                         |
| `yarn validate`      | Run formatting, lint, dependency rules, typecheck, and tests            |
| `yarn generate`      | Regenerate API client, Zod schemas, and MSW mocks from `openapi.yaml`   |
| `yarn graph`         | Regenerate `docs/assets/dependency-graph.svg` (requires GraphViz `dot`) |

## Docker & Deployment

Build the Nginx image locally (defaults `API_URL` to `http://localhost:30400/api`):

```bash
docker build -t realworld-frontend .
```

Prebuilt multi-arch (`linux/amd64`, `linux/arm64`) release images are published to GitHub Container Registry:

```bash
docker pull ghcr.io/yurisldk/realworld:latest
```

## Related Links

- [Backend (`node-express-realworld-example-app`)](https://github.com/yurisldk/node-express-realworld-example-app)
- [RealWorld Spec](https://github.com/gothinkster/realworld)
