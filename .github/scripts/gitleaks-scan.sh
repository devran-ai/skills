#!/usr/bin/env bash
# Secret scan over the full git history with a pinned gitleaks release (linux x64).
# The tarball is verified against the SHA-256 pinned in the workflow AND against the release checksums file
# before anything is extracted or run. Needs GITLEAKS_VERSION and GITLEAKS_SHA256; run from the repository root
# of a full-history checkout. Findings are redacted in the log.
set -euo pipefail

: "${GITLEAKS_VERSION:?}" "${GITLEAKS_SHA256:?}" "${RUNNER_TEMP:?}"
asset="gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz"
sums="gitleaks_${GITLEAKS_VERSION}_checksums.txt"
base="https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}"
dir="$RUNNER_TEMP/gitleaks"
repo="$PWD"

mkdir -p "$dir"
cd "$dir"
curl --fail --silent --show-error --location --proto '=https' --tlsv1.2 --retry 3 -o "$asset" "$base/$asset"
curl --fail --silent --show-error --location --proto '=https' --tlsv1.2 --retry 3 -o "$sums" "$base/$sums"

echo "${GITLEAKS_SHA256}  ${asset}" | sha256sum --check --strict -
grep -F "  ${asset}" "$sums" | sha256sum --check --strict -
tar -xzf "$asset" gitleaks
./gitleaks version

cd "$repo"
n="$(git rev-list --all --count)"
echo "scanning $n commits (full history)"
[ "$(git rev-parse --is-shallow-repository)" = "false" ] || { echo "FAIL: shallow checkout, full history required" >&2; exit 1; }
"$dir/gitleaks" git --redact --no-banner --verbose --exit-code 1 --log-opts="--all" "$repo"
