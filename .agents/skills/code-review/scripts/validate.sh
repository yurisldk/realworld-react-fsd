#!/usr/bin/env bash
# Validates changed files in realworld-react-fsd without mutating the working tree.
#
# Usage: validate.sh [base-ref]
#   without base-ref: staged, unstaged, and untracked changes
#   with base-ref:    all changes since git merge-base <base-ref> HEAD, committed or uncommitted
#
# Runs: Prettier (--check), ESLint (no --fix), tsc (--noEmit), depcruise, and related Vitest tests.
# Exit code: 0 when every executed check passes, 1 when any check fails, 2 on setup errors.
# Written for macOS bash 3.2: no mapfile, no associative arrays.

set -o pipefail

# -P resolves symlinks (works via both .agents/skills and .claude/skills).
root=$(cd -P "$(dirname "$0")/../../../.." && pwd) || exit 2
cd "$root" || exit 2

[ -d "$root/node_modules/.bin" ] || { echo "Missing node_modules/.bin; run 'yarn install' first." >&2; exit 2; }

if [ -n "$1" ]; then
  base=$(git merge-base "$1" HEAD) || { echo "Cannot find a merge base with '$1'" >&2; exit 2; }
  scope="changes since merge-base with $1 ($(git rev-parse --short "$base")), committed and uncommitted"
else
  base=HEAD
  scope="staged, unstaged, and untracked changes"
fi

files=()
while IFS= read -r -d '' f; do
  [ -f "$f" ] || continue
  case "$f" in
    src/shared/api/generated/*|node_modules/*|build/*|coverage/*) continue ;;
  esac
  files+=("$f")
done < <(
  git diff --name-only -z --diff-filter=d "$base" -- .
  git ls-files --others --exclude-standard -z -- .
)

# Deduplicate while preserving order (bash 3.2 safe).
unique_files=()
for f in "${files[@]}"; do
  seen=0
  for u in "${unique_files[@]}"; do
    if [ "$u" = "$f" ]; then seen=1; break; fi
  done
  [ "$seen" -eq 0 ] && unique_files+=("$f")
done
files=("${unique_files[@]}")

src_ts=()
any_ts=0
need_depcruise=0
need_full_eslint=0
need_full_vitest=0
src_related=()

for f in "${files[@]}"; do
  case "$f" in
    src/*.ts|src/*.tsx)
      src_ts+=("$f")
      src_related+=("$f")
      any_ts=1
      need_depcruise=1
      ;;
    vitest.config.mts)
      need_full_vitest=1
      any_ts=1
      ;;
    *.ts|*.tsx|*.mts)
      any_ts=1
      ;;
    src/*)
      src_related+=("$f")
      need_depcruise=1
      ;;
    .dependency-cruiser.js|tsconfig.json)
      need_depcruise=1
      any_ts=1
      ;;
    eslint.config.js)
      need_full_eslint=1
      ;;
  esac
done

status=0
summary=()

run() {
  local name=$1
  shift
  echo
  echo "=== $name"
  if "$@"; then
    summary+=("$name: PASS")
  else
    summary+=("$name: FAIL")
    status=1
  fi
}

skip() {
  summary+=("$1: SKIP ($2)")
}

echo "Scope: $scope"
echo "Changed files: ${#files[@]}"
for f in "${files[@]}"; do echo "  $f"; done

if [ ${#files[@]} -eq 0 ]; then
  echo
  echo "No changed files to validate."
  exit 0
fi

prettier_files=()
for f in "${files[@]}"; do
  case "$f" in
    *.ts|*.tsx|*.mts|*.js|*.mjs|*.jsx|*.json|*.md|*.css|*.scss|*.html|*.yml|*.yaml)
      prettier_files+=("$f")
      ;;
  esac
done

if [ ${#prettier_files[@]} -gt 0 ]; then
  run prettier ./node_modules/.bin/prettier --check --ignore-path .gitignore "${prettier_files[@]}"
else
  skip prettier "no formattable files changed"
fi

if [ "$need_full_eslint" -eq 1 ]; then
  run eslint ./node_modules/.bin/eslint . --max-warnings 0 --report-unused-disable-directives
elif [ ${#src_ts[@]} -gt 0 ]; then
  run eslint ./node_modules/.bin/eslint --max-warnings 0 --report-unused-disable-directives "${src_ts[@]}"
else
  skip eslint "no src TS/TSX or eslint config files changed"
fi

if [ "$any_ts" -eq 1 ]; then
  run tsc ./node_modules/.bin/tsc --noEmit
else
  skip tsc "no TS/TSX or tsconfig files changed"
fi

if [ "$need_depcruise" -eq 1 ]; then
  run depcruise ./node_modules/.bin/depcruise src --output-type err-long
else
  skip depcruise "no src or dependency-cruiser files changed"
fi

if [ "$need_full_vitest" -eq 1 ]; then
  run vitest ./node_modules/.bin/vitest run
elif [ ${#src_related[@]} -gt 0 ]; then
  run vitest ./node_modules/.bin/vitest related --run --passWithNoTests "${src_related[@]}"
else
  skip vitest "no src or vitest config files changed"
fi

echo
echo "=== Summary ($scope)"
for line in "${summary[@]}"; do echo "  $line"; done
exit $status
