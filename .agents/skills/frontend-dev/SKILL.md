---
name: frontend-dev
description: Plan or implement changes in realworld-react-fsd following the project architecture and code agreement. Use before designing or editing frontend code, including fixes after code review. Skip for read-only investigations and review-only requests.
---

# RealWorld Frontend Development

1. Read [agreement.md](../../references/agreement.md) before designing structure or editing files. Follow the three-layer page-scoped architecture (`src/app -> src/pages/* -> src/shared/*`) and keep page slices isolated.
2. Keep edits narrowly scoped to the requested task. Preserve unrelated existing code; do not refactor neighboring files opportunistically.
3. Never hand-edit `src/shared/api/generated/**`. When API contracts change, update `openapi.yaml` (or `orval.config.ts`) and run `yarn generate`.
4. For behavior changes, bug fixes, or new non-trivial logic, load [testing](../testing/SKILL.md) and add focused tests (including a regression test for a bug fix).
5. During implementation, run the narrowest relevant check (for example, `yarn test --no-coverage <path>`). Before finishing, run [validate.sh](../code-review/scripts/validate.sh) to verify formatting, ESLint, TypeScript, dependency rules, and adjacent tests.
6. If routing, webpack config, dependencies, or static assets changed, also verify `yarn build:prod`. Report only commands actually run and observed results.
