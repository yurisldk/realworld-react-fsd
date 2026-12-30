# Branch & Commit Workflow

Open-source Git workflow for `realworld-react-fsd`.

## Rules

- Commit only on explicit request. Never push or force-push without the user's explicit instruction.
- Never bypass git hooks (`--no-verify`). A failing `pre-commit` (`lint-staged`) or `pre-push` (`jest`) hook must be fixed, not skipped.
- Keep commits atomic and scoped to one coherent change. Do not mix unrelated refactors, formatting churn, or dependency upgrades into a feature or bug-fix commit.
- Use Conventional Commits validated with `.agents/skills/commit-title/scripts/check_title.sh` (see `.agents/skills/commit-title/SKILL.md`).
- Keep commit messages and PR descriptions clean: no `Co-Authored-By` trailers or AI tool mentions.

## Before Opening or Updating a PR

1. Run `.agents/skills/code-review/scripts/validate.sh <base-ref>` (for example, `master`) and confirm all checks pass.
2. If `openapi.yaml` or `orval.config.ts` changed, run `yarn generate` and re-run validation.
3. If webpack config, dependencies, routing, or assets changed, run `yarn build:prod` and check for bundle budget warnings.
4. Inspect `git diff <base-ref>...HEAD --stat` to verify no stray files, temporary artifacts, or unrelated edits remain.
