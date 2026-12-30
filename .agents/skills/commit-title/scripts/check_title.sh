#!/usr/bin/env bash
# Validates a Conventional Commit title: "<type>(<scope>): <summary>" or "<type>: <summary>",
# English, imperative mood, at most 72 characters total.
# Usage: check_title.sh "<title>"
# Exit code: 0 when there are no errors (warnings allowed), 1 otherwise.
# Written for macOS bash 3.2.

title=$1
errors=()
warnings=()

if [ -z "$title" ]; then
  echo "error: empty title"
  exit 1
fi

length=$(printf '%s' "$title" | LC_ALL=en_US.UTF-8 wc -m | tr -d ' ')
[ "$length" -le 72 ] || errors+=("length is $length characters; the limit is 72")

if ! printf '%s' "$title" | grep -Eq '^(feat|fix|refactor|perf|test|docs|build|ci|chore|style|revert)(\([a-z0-9._/-]+\))?!?: [a-z0-9]'; then
  errors+=("format must be '<type>(<optional-scope>): <lowercase summary>' with a valid Conventional Commit type")
fi

case "$title" in *.) errors+=("ends with a period") ;; esac
case "$title" in *"  "*|*" ") errors+=("has double or trailing spaces") ;; esac
if printf '%s' "$title" | LC_ALL=C grep -q '[^ -~]'; then
  errors+=("contains non-ASCII characters; write the title in English")
fi

summary=$(printf '%s' "$title" | sed -E 's/^[^:]*: //')
first=$(printf '%s' "$summary" | sed -E 's/^([A-Za-z-]+).*/\1/')
case "$first" in
  fixes|adds|updates|removes|changes|shows|makes|uses|moves|renames|improves|implements|refactors|replaces|supports|allows|prevents|handles|enables|disables|creates|deletes|hides|sets|returns)
    errors+=("'$first' is third person; use imperative mood (fix, not fixes)") ;;
  fixed|added|updated|removed|changed|showed|made|used|moved|renamed|improved|implemented|refactored|replaced|supported|allowed|prevented|handled|enabled|disabled|created|deleted|hid|returned)
    errors+=("'$first' is past tense; use imperative mood (fix, not fixed)") ;;
  *ed|*ing)
    warnings+=("'$first' may be past tense or a gerund; verify it completes 'If applied, this commit will ...'") ;;
esac

lower=$(printf '%s' "$summary" | tr '[:upper:]' '[:lower:]')
case "$lower" in
  "fix"|"fix review"|"fix bug"|"fix bugs"|"fix tests"|"update"|"updates"|"changes"|"minor fixes"|"wip"|"refactor"|"cleanup")
    errors+=("'$summary' is too generic; name what the change does") ;;
esac

for w in "${warnings[@]}"; do echo "warning: $w"; done
for e in "${errors[@]}"; do echo "error: $e"; done
if [ ${#errors[@]} -eq 0 ]; then
  echo "ok: $length/72 characters"
  exit 0
fi
exit 1
