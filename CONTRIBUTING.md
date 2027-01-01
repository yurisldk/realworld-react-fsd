# Contributing

Thanks for taking an interest in contributing to `realworld-react-fsd`.

## Local setup

```bash
docker compose up -d
yarn install
yarn dev
```

## Workflow

- Keep pull requests focused and scoped to one change.
- If you edit `openapi.yaml` or `orval.config.ts`, run `yarn orval` to regenerate API artifacts.
- Run `yarn validate` before opening a pull request (Prettier, ESLint, `dependency-cruiser`, TypeScript, and Vitest).
- Use [Conventional Commits](https://www.conventionalcommits.org/) (enforced by `commitlint` in `.husky/commit-msg`, max 72 characters in the subject line).

## AI-assisted contributions

AI coding assistants and agents are welcome - this repository includes [AGENTS.md](AGENTS.md) and skills in `.agents/` so your tools can pick up the architecture, layering rules, and commands automatically.

The expectations are the same as for any pull request:

- Understand the code you submit and be ready to discuss it in review.
- Run `yarn validate` (and `yarn test:e2e` for flow changes) locally and make sure checks pass.
- Write pull request descriptions and review replies in your own words.
