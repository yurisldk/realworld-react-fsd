---
name: code-review
description: Reviews changed React and TypeScript code in realworld-react-fsd against project architecture and conventions, with rule IDs, severities, and a validation report. Use for review requests in this repository, not for implementation tasks unless explicitly asked.
disable-model-invocation: true
---

# Frontend Code Review

Review changed code in `realworld-react-fsd` for correctness, architecture boundaries, and project conventions. A few high-confidence findings beat many speculative ones.

## Mode and Scope

Review only: do not edit files or run auto-fixing commands (`eslint --fix`, `prettier --write`, `yarn lint:fix`, `yarn format`) unless the user explicitly asks for fixes (see Fix mode).

- Default scope: staged, unstaged, and relevant untracked files.
- Branch or pull request: diff against its target branch (typically `master` or the PR base branch; ask if unclear).

Read changed files and enough surrounding code (routes, loaders, actions, callers, tests) to verify behavior. Do not review the entire repository unless asked.

## Steps

1. **Validation.** From the repository root run `.agents/skills/code-review/scripts/validate.sh` for the default scope or `.agents/skills/code-review/scripts/validate.sh <base-ref>` for a branch, and verify the printed file list matches the reviewed change. It runs Prettier (`--check`), ESLint (no `--fix`), `tsc --noEmit`, `depcruise`, and related Jest tests. Wait for it to finish. Skip only on a concrete environment/tool failure, and record the exact command, error, and uncovered risk.
2. **Requirements.** Check against the user's stated goal or linked issue/plan if provided. Separate confirmed requirements from proposals or open questions. If no explicit criteria exist, state acceptance as unverified. A missed requirement is `TASK-ACC`; an unrequested out-of-scope change is `TASK-SCOPE` (both Major by default).
3. **Correctness.** Runtime failures, broken route/loader/action contracts, missing `request.signal` propagation, stale optimistic UI state, unsafe types, input mutation, missing boundary handling, auth/cache leaks on 401 or logout.
4. **Conventions.** Read [agreement.md](../../references/agreement.md) and [rules.md](references/rules.md) completely, and check each applicable rule group on changed lines.

## What Counts as a Finding

A finding points to a changed or directly affected location, names a rule ID, explains the real impact, proposes a concrete fix, and was introduced by the change. Not findings: untouched pre-existing code, personal style preferences, unverified guesses. One root cause produces one finding under the most specific rule ID. Ambiguities needing author context go under `Questions`.

A validation failure caused by the change is a finding (`tsc` or `depcruise` boundary failures are Blocker). Pre-existing failures outside the change go only under `Validation`.

## Severity

- **Blocker:** breaks compilation, production build, or required functionality; likely runtime crash or auth/data leak; broken layer boundary or critical API contract; severe type escape at an important boundary.
- **Major:** real correctness, architecture, maintainability, or testability problem: stale state, cross-page coupling, bypassed validation/error handling, untested critical logic.
- **Minor:** localized convention violation without runtime impact.

## Output

Write the review prose in the user's language; keep rule IDs, code, file paths, and headings below as written.

```markdown
Review summary: N findings (X blocker, Y major, Z minor).

### [Major] Concise title

**Location:** `src/path/file.tsx:12`
Evidence and consequence.
**Rule:** `ARCH-01`: short rule statement.
**Suggested change:** Specific correction.
```

Order findings by severity, likelihood of impact, then file position. Follow with:

- `## Questions` (optional, omit when empty).
- `## Acceptance` (source of requirements or why acceptance is unverified; per confirmed criterion: `- <criterion>: covered (path:line or test) | not covered | cannot verify from diff`).
- `## Validation` (always: commands run and results, commands skipped and why, non-trivial behavior left untested).

Never claim a command passed unless it actually succeeded. With no findings write `Review summary: no actionable findings.` followed by `Acceptance` and `Validation`. If validation was incomplete, state what remains unvalidated instead of calling the change clean.

## Fix Mode

Only when explicitly requested, load [frontend-dev](../frontend-dev/SKILL.md) and apply the smallest fix per root cause while preserving behavior and avoiding unrelated churn; add tests via [testing](../testing/SKILL.md) when behavior changes. Run `validate.sh` once after the final edit and report the result.

## Conflicts

When a rule conflicts with compiler/framework behavior, `AGENTS.md`, generated code, or explicit user instructions, follow the higher-priority constraint and note why.
