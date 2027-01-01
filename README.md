# RealWorld Frontend

[RealWorld](https://github.com/gothinkster/realworld) Conduit app built with React 19, TypeScript, React Router 8, TanStack Query 5, and Zod 4 in a page-scoped Feature-Sliced Design (FSD) layout. Pairs with [node-express-realworld-example-app](https://github.com/yurisldk/node-express-realworld-example-app).

![RealWorld Conduit demo](https://github.com/user-attachments/assets/5c7bd332-944e-4963-bc33-e1f47615a2d1)

## Quick Start

Requires Node.js 22+, Yarn, and Docker.

```bash
docker compose up -d   # PostgreSQL + API on http://localhost:30400/api
yarn install           # installs deps and runs Orval codegen from openapi.yaml
yarn dev               # opens dev server on http://localhost:30401
```

<details>
<summary>Other run modes, demo accounts, and cleanup</summary>

**Run frontend in Docker (Nginx production build):**

```bash
docker build -t realworld-frontend .
docker run --rm -p 30401:80 realworld-frontend
# or use the prebuilt image:
docker run --rm -p 30401:80 ghcr.io/yurisldk/realworld:latest
```

**Run against a local backend:** start [node-express-realworld-example-app](https://github.com/yurisldk/node-express-realworld-example-app) on port `30400` instead of `docker compose up -d`.

**Demo accounts** (seeded automatically when DB is empty; password for all: `demo1234`):
`demo@example.com`, `alice@example.com`, `bob@example.com`.

**Environment overrides:** copy `.env.example` to `.env` to change `API_URL` or `PORT`.

**macOS with Colima:** run `colima start --cpu 2 --memory 2` before `docker compose up -d`, and `docker compose down && colima stop` when done.

</details>

## Architecture

Three-layer page-scoped FSD structure with strict one-way dependencies enforced by `dependency-cruiser`:

```mermaid
flowchart LR
  app["src/app (router, layout, errors)"]
  pages["src/pages/* (isolated route slices)"]
  shared["src/shared (API client, router, UI)"]
  openapi["openapi.yaml"]

  app --> pages
  app --> shared
  pages --> shared
  openapi -. Orval .-> shared
```

- `src/app/` — application shell, root router, layout, providers, root error boundary
- `src/pages/` — isolated vertical route slices (lazy routes, loaders, actions, UI)
- `src/shared/` — API client, Orval-generated fetchers/Zod schemas (`src/shared/api/generated`), shared UI
- `e2e/` — Playwright smoke suite covering core user flows
- `docker/` — Nginx SPA config (`nginx.conf`)

Production builds enforce a `400 KiB` initial entrypoint budget via route code-splitting and async `zod` chunks.

## Commands

| Command         | What it does                                                                |
| --------------- | --------------------------------------------------------------------------- |
| `yarn dev`      | Start Rspack dev server (`http://localhost:30401`)                          |
| `yarn build`    | Build production bundle (`--env analyzer=true` for detailed bundle stats)   |
| `yarn test`     | Run Vitest + Testing Library + MSW tests (`--coverage` for coverage report) |
| `yarn test:e2e` | Run Playwright smoke suite (requires running backend on `:30400`)           |
| `yarn lint`     | Run ESLint across the repository (`--fix` to auto-fix)                      |
| `yarn validate` | Run Prettier check, ESLint, `dependency-cruiser`, TypeScript, and Vitest    |

Other tools via Yarn: `yarn orval` (regenerate API client/schemas from `openapi.yaml`), `yarn prettier --write .` (format files), `yarn cross-env E2E_BASE_URL=http://localhost:30401 yarn test:e2e` (run Playwright against a running container).

## Docker

Multi-arch (`linux/amd64`, `linux/arm64`) release images are published to GitHub Container Registry:

```bash
docker pull ghcr.io/yurisldk/realworld:latest
```

## Contributing

Pull requests are welcome, including AI-assisted ones. See [CONTRIBUTING.md](CONTRIBUTING.md) for workflow details and [AGENTS.md](AGENTS.md) for repository conventions.
