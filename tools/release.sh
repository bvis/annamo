#!/usr/bin/env bash
# Publishes the current commit as a GitHub release. GitHub runs it after the
# checks on main (.github/workflows/ci.yml); nobody needs to run it by hand.
set -euo pipefail
version=$(node tools/version.mjs)
tag="v$version"
if git rev-parse -q --verify "refs/tags/$tag" >/dev/null; then
  echo "$tag exists already"; exit 0   # a repeated run, or two commits in one minute
fi
notes=$(mktemp)
if last=$(git describe --tags --abbrev=0 --match 'v2*' HEAD 2>/dev/null); then
  git log --no-merges --format='- %s' "$last..HEAD" > "$notes"
else
  echo 'The first numbered release of SimBarna.' > "$notes"
fi
[ -s "$notes" ] || git log -1 --format='- %s' > "$notes"
gh release create "$tag" --target "$(git rev-parse HEAD)" --title "SimBarna $version" --notes-file "$notes"
