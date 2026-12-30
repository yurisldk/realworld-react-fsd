---
name: commit-title
description: Drafts and validates a one-line Conventional Commit title for the current changes, in English imperative mood, at most 72 characters. Use when the user asks for a commit title or message, or when preparing a commit.
---

# Commit Title

Suggest one Conventional Commit title for the current changes. This skill is read-only: never stage, commit, push, or edit files while selecting a title.

## Format

- One line: `<type>(<optional-scope>): <summary>` or `<type>: <summary>`, at most 72 characters total.
- Allowed types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`, `style`, `revert`.
- English only, lowercase start after `: `, imperative mood (completes "If applied, this commit will ...": `add`, `fix`, `remove`, not `added`, `fixes`, `removing`).
- No trailing period, no double spaces, no `Co-Authored-By` trailers or AI mentions.
- Be specific: describe what the change does (`fix(home): normalize empty tag query param`), not generic labels (`fix bug`, `update`, `cleanup`).

## Steps

1. Inspect changes: run `git diff --staged --stat`. If nothing is staged, inspect `git status --short` and `git diff --stat`, plus relevant untracked files. Read only the hunks needed to understand the change.
2. If there are no changes, say so and stop.
3. If the changes contain unrelated topics that should not share one commit, say so and propose one validated title per group.
4. Validate every drafted title from the repository root:
   `.agents/skills/commit-title/scripts/check_title.sh "<title>"`
   Fix all reported errors and re-run until it prints `ok`. Do not count characters manually.
5. For a title-only request, reply with the validated title in a code block and at most one brief note if splitting is recommended.
