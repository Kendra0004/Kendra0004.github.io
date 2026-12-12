#!/usr/bin/env bash
# Publish the built site (dist/) to the gh-pages branch — the branch
# GitHub Pages serves at https://kendra0004.github.io/.
#
# Usage:  npm run deploy
#
# Safe by design:
#  - builds first (a failed build aborts before anything is pushed)
#  - works in a temporary git worktree — your source files on the
#    main branch are never touched, never checked out
#  - skips the push entirely if the build is identical to what is
#    already published
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BRANCH="gh-pages"
REMOTE="origin"

cd "$ROOT"

echo "==> 1/3 Building site"
npm run build

if [ ! -f dist/index.html ]; then
  echo "ERROR: dist/index.html missing after build" >&2
  exit 1
fi

echo "==> 2/3 Staging $BRANCH in a temporary worktree"
WORK="$(mktemp -d)"
cleanup() { git worktree remove --force "$WORK" 2>/dev/null || true; }
trap cleanup EXIT

git worktree add --force "$WORK" "$BRANCH"

# Replace the worktree contents with the fresh build (keep the .git
# pointer file that makes it a worktree).
find "$WORK" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -r dist/. "$WORK"/

cd "$WORK"
git add -A

if git diff --cached --quiet; then
  echo "==> 3/3 No changes — site already up to date, nothing pushed."
  exit 0
fi

echo "==> 3/3 Committing and pushing to $REMOTE/$BRANCH"
git commit -m "Deploy: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
git push "$REMOTE" "$BRANCH"

echo "Done. GitHub Pages rebuilds in ~1 minute:"
echo "  https://kendra0004.github.io/"
