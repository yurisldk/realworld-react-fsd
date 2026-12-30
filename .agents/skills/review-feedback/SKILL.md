---
name: review-feedback
description: Triages pull request reviewer comments in realworld-react-fsd - decides per comment whether to fix, argue with technical evidence, or ask the author, drafts concise replies, and applies only confirmed fixes.
disable-model-invocation: true
---

# Pull Request Review Feedback

Treat a reviewer comment as a technical question to evaluate, not a blind command. Change code for real defects or project rules; when the code already meets project standards, keep it and reply with concise evidence.

## Input

Comments pasted by the user (or fetched from the PR when explicitly asked): author, `path:line`, comment body, thread context. Always read the referenced code in the current working tree because line numbers may have shifted.

## Verdict per Comment

Choose the first category that applies:

1. **Fix**: real defect (bug, runtime/type risk, missing edge case, broken contract), or violation of [agreement.md](../../references/agreement.md) / [rules.md](../code-review/references/rules.md).
2. **Argue**: code already follows project rules, or the requested change would weaken safety, violate layer boundaries, break generated API contracts, or exceed task scope. Cite the exact rule, runtime behavior, or file location.
3. **Ask**: intent is ambiguous or requires a product/scope decision from the author.
4. **Argue** for pure personal preference with no defect or rule behind it; if repeated across PRs, list it under `Rule candidates`.

Before accepting a suggested snippet, verify it preserves edge-case semantics (for example, `0`/`''`/`false` handling, abort signals, 401 cache cleanup).

## Report (Before Any Edit)

Write the triage report in the user's language; draft PR replies in English (matching the repository language) unless asked otherwise:

```markdown
### 1. `src/path/file.tsx:34` - Fix | Argue | Ask

> First line of the comment
> Why: one or two concise sentences.
> Reply: concise polite reply ready to paste into the PR thread.
```

Keep replies to one or two sentences, with no mention of AI. For `Fix`, state what will change. Add a `Rule candidates` section at the end only when repeated uncodified preferences appear.

Stop and wait for the user to confirm or adjust verdicts before editing code.

## Apply

1. Load [frontend-dev](../frontend-dev/SKILL.md) before editing. Apply only confirmed `Fix` items with the smallest diff; add tests via [testing](../testing/SKILL.md) when behavior changes.
2. Run `.agents/skills/code-review/scripts/validate.sh` after the final fix.
3. Commit only on explicit request, using [commit-title](../commit-title/SKILL.md).
4. Return updated PR replies reflecting the actual changes made.
