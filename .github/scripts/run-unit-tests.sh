#!/usr/bin/env bash
# Runs every unit test file on its own (never the whole suite in one runner process) with a per-test timeout.
# Run from the repository root. Exit 1 when any file fails; every file runs even after a failure.
set -euo pipefail

shopt -s nullglob
files=(tests/scripts/*.test.mjs)
[ "${#files[@]}" -gt 0 ] || { echo "no test files found under tests/scripts" >&2; exit 1; }
failed=()
for f in "${files[@]}"; do
  echo "::group::node --test $f"
  if ! node --test --test-timeout=240000 "$f"; then failed+=("$f"); fi
  echo "::endgroup::"
done
if [ "${#failed[@]}" -gt 0 ]; then
  echo "FAIL: ${#failed[@]} of ${#files[@]} test files failed: ${failed[*]}" >&2
  exit 1
fi
echo "all ${#files[@]} test files passed"
