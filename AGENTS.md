# RealWorld React (Page-Scoped FSD)

## Repository

- Public open-source repository. Never commit secrets, personal data, or machine-local paths.
- Local `.env.development`, `.env.production`, and `.env.compose` hold demo defaults (`API_URL=http://localhost:30400/api`, dev port `30401`); treat them as demo config, never put real credentials there.
- Generated API artifacts live in `src/shared/api/generated` (git-ignored). Never hand-edit generated files. Change `openapi.yaml` or `orval.config.ts` and run `yarn generate`.
- Commit only on explicit request. Never push without confirmation and never bypass git hooks with `--no-verify`.

## Architecture

- Three-layer page-scoped structure: `src/app` (shell, root router, layout, root error boundary), `src/pages/*` (vertical route slices), `src/shared/*` (API client, router middleware/context, utilities, shared UI).
- Layer direction is strictly `app -> pages -> shared`. `src/shared` must not import from `src/pages` or `src/app`; a page slice must not import from another page slice or `src/app`; no circular dependencies.
- Stack: React 19, TypeScript, React Router 7 (lazy routes, middleware, context, loaders, actions, `useFetcher`), TanStack Query 5, Zod 4 (`zod/mini`), Orval 8, Webpack 5, Jest 29, Testing Library 16, MSW 2.
- Path aliases: `~app/*`, `~pages/*`, `~shared/*`.

## Workflows and Skills

- Before planning or editing `src/`, load [.agents/skills/frontend-dev/SKILL.md](.agents/skills/frontend-dev/SKILL.md) and read [.agents/references/agreement.md](.agents/references/agreement.md).
- For new or updated tests, load [.agents/skills/testing/SKILL.md](.agents/skills/testing/SKILL.md).
- For code reviews, load [.agents/skills/code-review/SKILL.md](.agents/skills/code-review/SKILL.md).
- For triaging pull request comments, load [.agents/skills/review-feedback/SKILL.md](.agents/skills/review-feedback/SKILL.md).
- For commit titles and branch workflow, read [.agents/references/branch.md](.agents/references/branch.md) and use [.agents/skills/commit-title/SKILL.md](.agents/skills/commit-title/SKILL.md).

## Verification

- Validate changed files (check-only Prettier, ESLint, `tsc`, `depcruise`, adjacent Jest tests):
  `.agents/skills/code-review/scripts/validate.sh [base-ref]`
- Full quality check: `yarn check` (`format:check`, `lint`, `lint:deps`, `typecheck`, `test --no-coverage`)
- Regenerate API client and `zod/mini` schemas after `openapi.yaml` changes: `yarn generate`
- Run targeted tests: `yarn test --no-coverage <path>`
- Production build: `yarn build:prod`
- Never weaken checks (`@ts-ignore`, `eslint-disable`, skipped tests) to force a pass. Report only commands actually run and observed results.
