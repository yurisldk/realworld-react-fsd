# 🙌 RealWorld example app 🍰 Feature-Sliced Design

A modern implementation of the [RealWorld](https://github.com/gothinkster/realworld) app built with React, TypeScript, React Router, React Query, and Zod.

![Realworld example app](./logo.gif)

## About the Project

This project is an educational and demonstration Medium-clone built with the Feature-Sliced Design (FSD) architectural approach and modern frontend tools. It is suitable for learning, experimentation, and as a template for large-scale applications.

![Preview][preview-domain]

## Quick Start

Both the frontend (`http://localhost:30401`) and backend (`http://localhost:30400/api`) can run locally or in Docker in any combination.

Requires Node.js, Yarn, and Docker with Docker Compose. On macOS, you can use [Docker Desktop](https://www.docker.com/products/docker-desktop/) or [Colima](https://github.com/abiosoft/colima) (start it first):

```bash
colima start --cpu 2 --memory 2
```

### 1. Start the backend (`http://localhost:30400/api`)

- **Container (recommended — no need to clone the backend repo):**

```bash
docker compose up -d
```

- **Local backend:** start it from [node-express-realworld-example-app](https://github.com/yurisldk/node-express-realworld-example-app) (`docker compose up -d --build` in Docker, or `docker compose up -d db && yarn install && yarn migrate && yarn dev` on host).

### 2. Start the frontend (`http://localhost:30401`)

- **Local dev server (recommended for development):**

```bash
yarn install
yarn start
```

`yarn install` automatically generates the API client from `openapi.yaml`.

- **Container (production Nginx build):**

```bash
docker build -t realworld-frontend .
docker run --rm -p 30401:80 realworld-frontend
```

Or run the prebuilt image directly: `docker run --rm -p 30401:80 ghcr.io/yurisldk/realworld:latest`.

### Notes & Cleanup

- Optional: copy `.env.example` to `.env` only if you want to override `API_URL` or `PORT`.
- Demo accounts (when seeded, password for all: `test-password`): `maxuser@example.com`, `noimageuser@example.com`, `nobiouser@example.com`, `minuser@example.com`.
- Stop containers: `docker compose down` (and `colima stop` on macOS if using Colima).

## Tech Stack

- **React 19**
- **TypeScript**
- **React Router 7**
- **TanStack React Query 5**
- **Zod 4**
- **Webpack 5**
- **Jest**
- **Testing Library**
- **MSW**
- **ESLint**
- **Prettier**
- **Orval**

## Project Structure

- `src/app` — application shell, root router, layout, providers, root error handling
- `src/pages` — page-scoped route modules and page UI
- `src/shared` — reusable API layer, utilities, router helpers, and shared UI

## Architecture Notes

The codebase uses a page-scoped structure rather than a full multi-layer FSD tree.

- The root router is defined in `src/app/browser-router.tsx`.
- Pages expose route objects from `src/pages/*/*.route.ts`.
- Route modules are lazy-loaded to keep the initial bundle smaller.
- Data fetching is handled in route loaders with React Query.
- Mutations are handled in route actions and usually validate `formData` with Zod before calling the API.
- Shared routing helpers, API utilities, and common UI live in `src/shared`.

## Runtime Patterns

- **Lazy route modules**: page components, loaders, and actions are loaded on demand.
- **Route loaders**: async page data is prepared through React Router loaders backed by React Query.
- **Route actions**: form submissions and mutations are handled declaratively through React Router actions.
- **Auth middleware**: route middleware restores the current user and protects auth-only flows.
- **Validation before API calls**: form data is validated with Zod-based helpers before mutations run.
- **Optimistic UI**: interactive actions such as follow and favorite use fetcher-driven optimistic state.
- **Error boundaries**: the root router renders a dedicated fallback for route and auth failures.

## Development Workflow

- Webpack Dev Server is used for local development.
- Husky hooks are configured for pre-commit and pre-push checks.
- Generated API code is produced from OpenAPI through Orval (with native `zod/mini` v4 schemas).
- Root `Dockerfile` and `nginx.conf` are used for the containerized frontend build.

### Dependency Graph

![Dependency Graph][dependency-graph-domain]

### Bundle Analyze

![Bundle Analyze][bundle-analyze-domain]

## Scripts

- `yarn start` — starts the development server.
- `yarn build:dev` — builds the app in development mode.
- `yarn build:prod` — builds the production bundle.
- `yarn analyze:prod` — builds the production bundle with bundle analyzer enabled.
- `yarn test` — runs Jest tests.
- `yarn test:coverage` — runs Jest tests with coverage report.
- `yarn typecheck` — runs TypeScript type checking (`tsc --noEmit`).
- `yarn lint` — checks ESLint rules under `src` with zero warnings allowed.
- `yarn eslint` — lints and auto-fixes files under `src`.
- `yarn lint:deps` — checks architectural layer boundaries and cycles with `dependency-cruiser`.
- `yarn format:check` — checks Prettier formatting without writing files.
- `yarn prettier` — formats the repository with Prettier.
- `yarn validate` — runs formatting, lint, dependency rules, typecheck, and tests.
- `yarn graph` — generates a dependency graph preview for `src`.[^1]
- `yarn generate` — regenerates API artifacts from the OpenAPI schema.
- `yarn format:generated` — formats generated API files.
- `yarn prepare` — installs Husky hooks.

[^1]:
    This assumes the GraphViz `dot` command is available - on most linux and
    comparable systems this will be. In case it's not, see
    [GraphViz' download page](https://www.graphviz.org/download/) for instructions
    on how to get it on your machine.

## Deployment

Build image (defaults `API_URL` to `http://localhost:30400/api`):

```bash
docker build -t realworld-frontend .
```

Released images are published to GitHub Container Registry:

```bash
docker pull ghcr.io/yurisldk/realworld:2.1.0
docker pull ghcr.io/yurisldk/realworld:latest
```

Release images are built with `API_URL=http://localhost:30400/api` by default.

[dependency-graph-domain]: ./dependency-graph-preview.svg
[preview-domain]: ./preview.gif
[bundle-analyze-domain]: ./bundle-analyze.png
