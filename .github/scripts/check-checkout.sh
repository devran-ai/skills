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

# Byte-level proof for the shipped content: no CR in any text file under plugins/ (grep -I skips binary files).
# grep exits 0 = matches, 1 = no match, >1 = error; only 1 is a pass.
set +e
cr_files="$(grep -rIl $'\r' plugins)"
rc=$?
set -e
if [ "$rc" -eq 0 ]; then
  echo "FAIL: CR bytes under plugins/:" >&2
  echo "$cr_files" >&2
  exit 1
elif [ "$rc" -ne 1 ]; then
  echo "FAIL: grep error ($rc) while scanning plugins/ for CR bytes" >&2
  exit 1
fi
echo "no CR bytes under plugins/"
