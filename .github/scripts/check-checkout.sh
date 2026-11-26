#!/usr/bin/env bash
# Verifies the checkout itself: nothing was silently dropped (Windows long paths) and no CR line endings
# arrived (core.autocrlf=true must not win over .gitattributes `* text=auto eol=lf`).
# Run from the repository root.
set -euo pipefail

echo "core.autocrlf=$(git config --get core.autocrlf || echo '<unset>')  core.longpaths=$(git config --get core.longpaths || echo '<unset>')"

deleted="$(git ls-files --deleted)"
if [ -n "$deleted" ]; then
  echo "FAIL: tracked files missing from the working tree (dropped at checkout?):" >&2
  echo "$deleted" >&2
  exit 1
fi
if [ -n "$(git status --porcelain)" ]; then
  echo "FAIL: working tree differs from the commit right after checkout:" >&2
  git status --short >&2
  exit 1
fi

# `git ls-files --eol` prints "i/<index eol>  w/<worktree eol>  attr/...<TAB>path".
bad="$(git ls-files --eol | awk '$1 ~ /^i\/(crlf|mixed)$/ || $2 ~ /^w\/(crlf|mixed)$/')"
if [ -n "$bad" ]; then
  echo "FAIL: CRLF or mixed line endings (index or working tree):" >&2
  echo "$bad" >&2
  exit 1
fi
echo "checkout ok: no missing files, no CRLF/mixed line endings in the index or the working tree"

# Byte-level proof for the shipped content: no CR in any text file under plugins/ and installers/ (find-cr.mjs skips
# binary files). installers/install-windows.cmd is LF here too; the package build writes it with CRLF.
# find-cr.mjs exits 0 = no CR, 1 = CR found (files listed), 2 = error; only 0 is a pass.
for dir in plugins installers; do
  # An LTS branch cut before installers/ existed has no such folder: nothing to scan there.
  [ -d "$dir" ] || { echo "no $dir/ in this checkout, skipped"; continue; }
  set +e
  cr_files="$(node .github/scripts/find-cr.mjs "$dir")"
  rc=$?
  set -e
  if [ "$rc" -eq 1 ]; then
    echo "FAIL: CR bytes under $dir/:" >&2
    echo "$cr_files" >&2
    exit 1
  elif [ "$rc" -ne 0 ]; then
    echo "FAIL: error ($rc) while scanning $dir/ for CR bytes" >&2
    exit 1
  fi
  echo "no CR bytes under $dir/"
done
