#!/bin/bash
# Installs, updates or removes the Devran plugins for Claude Code (macOS / Linux).
# One command, safe to run again:
#   bash install.sh                          installs every plugin whose zip lies next to this script (all seven in the combined package)
#   bash install.sh casework wiki-pages      installs (or updates) only those; other Devran plugins stay as they are
#   bash install.sh --uninstall              removes the devran marketplace and all its plugins
# The SHA-256 check is required; NO_CHECKSUM=1 skips it (only for zips you built yourself).
# DEST=<folder> changes where the local marketplace folder is kept (default: ~/claude-plugins).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
DEST="${DEST:-$HOME/claude-plugins}"
MARKET="devran"
ALL="casework model-testing test-port wiki-pages author-voice aidd-orchestrator production-readiness"
step() { printf '\033[36m==> %s\033[0m\n' "$1"; }

usage() {
  echo "Usage: bash install.sh [plugin ...]     install or update the named plugins (default: every plugin whose zip is next to this script)"
  echo "       bash install.sh --uninstall      remove the devran marketplace and its plugins"
  echo "Plugins: $ALL"
}

description() {
  case "$1" in
    casework) echo "Designs, builds and tests applications on Pega Platform and Pega Infinity through Pega's Infinity Authoring plugin. Independent; not affiliated with Pegasystems Inc.";;
    model-testing) echo "Works with Tricentis Tosca: failure analysis, TestCases, TCPs and ExecutionLists through Tosca Commander. Independent; not affiliated with Tricentis GmbH.";;
    test-port) echo "Migrates Tricentis Tosca tests to Playwright Test (TypeScript) and proves each migrated test. Independent; not affiliated with Tricentis GmbH, Pegasystems Inc. or Microsoft Corporation.";;
    wiki-pages) echo "Writes, updates and reviews pages for Confluence and other wikis. Independent; not affiliated with Atlassian Pty Ltd.";;
    author-voice) echo "Drafts and reviews posts, articles and replies in your own voice, with an independent read-only reviewer. Never publishes.";;
    aidd-orchestrator) echo "Turns a Claude Code session into an AI-driven-development orchestrator: routes work to subagents and gates changes on re-run tests plus an independent review.";;
    production-readiness) echo "Assesses whether a codebase is ready for production: a weighted score across 10 audit domains, blocker rules for security and quality, evidence for every point and a human Go/No-Go.";;
    *) echo "Claude Code plugin.";;
  esac
}

start_command() {
  case "$1" in
    test-port) echo "/test-port:migrate";;
    *) echo "/$1:$1";;
  esac
}

in_list() { case " $2 " in *" $1 "*) return 0;; *) return 1;; esac; }

# Plugin folders (those with a plugin.json) in a local catalogue folder: the plugins of this package and any others in it.
catalogue_names() { local d; for d in "$1"/plugins/*/; do [ -f "$d/.claude-plugin/plugin.json" ] && basename "$d"; done; return 0; }
# Every plugin this script may have installed: its own list plus whatever the catalogue folder holds, once each.
all_names() { { for p in $ALL; do echo "$p"; done; catalogue_names "$1"; } | sort -u; }

# ---- arguments ----
UNINSTALL=0
SEL=""
for a in "$@"; do
  case "$a" in
    --uninstall) UNINSTALL=1;;
    -h|--help) usage; exit 0;;
    -*) echo "Unknown option: $a"; usage; exit 2;;
    *)
      if in_list "$a" "$ALL"; then if ! in_list "$a" "$SEL"; then SEL="$SEL $a"; fi; else echo "Unknown plugin: $a"; usage; exit 2; fi;;
  esac
done
if [ "$UNINSTALL" = "1" ] && [ -n "$SEL" ]; then echo "--uninstall removes all Devran plugins; do not combine it with plugin names."; exit 2; fi

find_zip() {
  local name="$1" f b best=""
  for f in "$HERE"/"$name"-*.zip; do
    [ -f "$f" ] || continue
    b="$(basename "$f")"
    if printf '%s' "$b" | grep -Eq "^$name-[0-9]+\.[0-9]+\.[0-9]+\.zip\$"; then best="$best$f"$'\n'; fi
  done
  printf '%s' "$best" | sort -V | tail -1
}

# No names given: every plugin whose zip lies next to this script, in canonical order.
if [ -z "$SEL" ] && [ "$UNINSTALL" = "0" ]; then
  for p in $ALL; do
    if [ -n "$(find_zip "$p")" ]; then SEL="$SEL $p"; fi
  done
  [ -n "$SEL" ] || { echo "No plugin zip (<name>-<x.y.z>.zip) found next to this script. Use the complete install folder."; exit 1; }
fi

# ---- the packages are checked before anything else happens ----
ZIPS=""   # lines "name|path"
if [ "$UNINSTALL" = "0" ]; then
  SUMS="$HERE/SHA256SUMS.txt"
  if [ "${NO_CHECKSUM:-}" = "1" ]; then
    echo "Note: the SHA-256 check is skipped (NO_CHECKSUM=1)."
  else
    [ -f "$SUMS" ] || { echo "SHA256SUMS.txt is missing next to the zips: the packages cannot be checked. Use the complete install folder (or NO_CHECKSUM=1 for zips you built yourself)."; exit 1; }
  fi
  for p in $SEL; do
    z="$(find_zip "$p")"
    [ -n "$z" ] && [ -f "$z" ] || { echo "No $p zip found next to this script."; exit 1; }
    if [ "${NO_CHECKSUM:-}" != "1" ]; then
      b="$(basename "$z")"
      want="$(awk -v f="$b" '$2==f {print $1}' "$SUMS" | head -1)"
      [ -n "$want" ] || { echo "SHA256SUMS.txt has no line for $b."; exit 1; }
      have="$(shasum -a 256 "$z" | awk '{print $1}')"
      [ "$want" = "$have" ] || { echo "SHA-256 mismatch for $b: expected $want, got $have. Do not install this file."; exit 1; }
    fi
    ZIPS="$ZIPS$p|$z"$'\n'
  done
  [ "${NO_CHECKSUM:-}" = "1" ] || step "SHA-256 OK for $(printf '%s' "$ZIPS" | grep -c '|') package(s)"
fi

# ---- Claude Code ----
CLAUDE="$(command -v claude || true)"
if [ -z "$CLAUDE" ]; then
  APP="$HOME/Library/Application Support/Claude/claude-code"
  CLAUDE="$(ls -d "$APP"/*/*/claude.app/Contents/MacOS/claude 2>/dev/null | sort -V | tail -1 || true)"
fi
[ -n "$CLAUDE" ] && [ -x "$CLAUDE" ] || { echo "Claude Code not found. Install it: https://code.claude.com/docs/en/setup"; exit 1; }

# ---- a running Claude app reloads plugins after the change; warn once, before the first claude call ----
if pgrep -x Claude >/dev/null 2>&1 || pgrep -x claude >/dev/null 2>&1; then
  echo "Claude is running. The installer will continue; restart Claude afterwards so the plugins reload."
fi

# ---- uninstall ----
if [ "$UNINSTALL" = "1" ]; then
  step "Removing the Devran plugins"
  for p in $(all_names "$DEST/$MARKET"); do "$CLAUDE" plugin uninstall "$p@$MARKET" >/dev/null 2>&1 || true; done
  "$CLAUDE" plugin marketplace remove "$MARKET" >/dev/null 2>&1 || true
  if [ -d "$DEST/$MARKET" ]; then mv "$DEST/$MARKET" "$DEST/$MARKET.removed-$(date +%Y%m%d-%H%M%S)"; fi
  echo "Removed. The files are kept in $DEST (folders named $MARKET.removed-*); delete them when you no longer need them."
  echo "Claude Code also deleted the plugins' saved data (for example the author-voice posted log)."
  exit 0
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
if in_list test-port "$SEL" && [ "$NODE_MAJOR" -lt 22 ]; then echo "Note: test-port needs Node.js 22 or later to run (found: $(node --version 2>/dev/null || echo none)). Install it from https://nodejs.org before your first migration."; fi

# ---- earlier plugins with the old names: warn, never remove ----
CFG="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
LIST="$("$CLAUDE" plugin list 2>&1 || true)"
have_plugin() {
  if [ -f "$CFG/plugins/installed_plugins.json" ] && grep -qF "\"$1\"" "$CFG/plugins/installed_plugins.json"; then return 0; fi
  printf '%s\n' "$LIST" | grep -qF "$1"
}
warn_old() {  # old id, old folder, successor
  if in_list "$3" "$SEL" && have_plugin "$1"; then
    echo "NOTE: $1 does the same as $3; with both installed Claude sees the same skill twice. To remove the old one: bash install.sh --uninstall (run it in the old package's $2 folder; Windows: powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall). This installer removes nothing from it."
  fi
}
warn_old "pega-companion@qa-pega" "pega-companion-install" "casework"
warn_old "tosca-companion@qa-tosca" "tosca-companion-install" "model-testing"
warn_old "tosca-to-playwright@qa-migration" "tosca-to-playwright-install" "test-port"
warn_old "author-voice-companion@qa-author-voice" "author-voice-companion-install" "author-voice"

# ---- read the packages ----
step "Reading the packages"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
NEW="$TMP/market"
mkdir -p "$NEW/.claude-plugin" "$NEW/plugins" "$TMP/x"
SUMMARY=""
while IFS='|' read -r p z; do
  [ -n "$p" ] || continue
  mkdir -p "$TMP/x/$p"
  unzip -q "$z" -d "$TMP/x/$p"
  PJ="$TMP/x/$p/$p/.claude-plugin/plugin.json"
  [ -f "$PJ" ] || { echo "Unexpected zip layout in $(basename "$z"): no $p/.claude-plugin/plugin.json inside."; exit 1; }
  pname="$(sed -n 's/^ *"name": *"\([^"]*\)".*/\1/p' "$PJ" | head -1)"
  pver="$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$PJ" | head -1)"
  [ "$pname" = "$p" ] || { echo "$(basename "$z") holds the plugin '$pname', expected '$p'."; exit 1; }
  mv "$TMP/x/$p/$p" "$NEW/plugins/$p"
  SUMMARY="$SUMMARY $p $pver;"
done <<EOF
$ZIPS
EOF
step "Package '$MARKET':$SUMMARY"

# ---- the new folder goes in next to the old one; the old one comes back if the install fails ----
mkdir -p "$DEST"
OLD=""
if [ -d "$DEST/$MARKET" ]; then
  OLD="$DEST/$MARKET.old-$(date +%Y%m%d-%H%M%S)"
  n=1; while [ -e "$OLD" ]; do OLD="$DEST/$MARKET.old-$(date +%Y%m%d-%H%M%S)-$n"; n=$((n+1)); done
  mv "$DEST/$MARKET" "$OLD"
  # Devran plugins installed earlier and not named now stay as they are.
  for p in $(catalogue_names "$OLD"); do
    if ! in_list "$p" "$SEL" && [ -d "$OLD/plugins/$p" ]; then cp -R "$OLD/plugins/$p" "$NEW/plugins/$p"; fi
  done
fi

{
  echo '{'
  echo '  "name": "devran",'
  echo '  "owner": { "name": "Devran" },'
  echo '  "metadata": {'
  echo '    "description": "Independent Claude Code plugins for test engineering, wiki writing, author-voice drafting and AI-driven-development orchestration."'
  echo '  },'
  echo '  "allowCrossMarketplaceDependenciesOn": ["Pega"],'
  echo '  "plugins": ['
  first=1
  for p in $(catalogue_names "$NEW"); do
    [ -d "$NEW/plugins/$p" ] || continue
    if [ "$first" = "1" ]; then first=0; else printf ',\n'; fi
    printf '    { "name": "%s", "description": "%s", "source": "./plugins/%s" }' "$p" "$(description "$p")" "$p"
  done
  printf '\n'
  echo '  ]'
  echo '}'
} > "$NEW/.claude-plugin/marketplace.json"
# Guides: keep those of plugins installed earlier, then add (or refresh) the ones in this package.
mkdir -p "$NEW/guides"
if [ -n "$OLD" ] && [ -d "$OLD/guides" ]; then cp -R "$OLD/guides/." "$NEW/guides/"; fi
if [ -d "$HERE/guides" ]; then cp -R "$HERE/guides/." "$NEW/guides/"; fi
mv "$NEW" "$DEST/$MARKET"

installed_names() { catalogue_names "$DEST/$MARKET"; }

install_from() {
  local p out
  # Keep each plugin's saved data across an update.
  for p in $(all_names "$DEST/$MARKET"); do "$CLAUDE" plugin uninstall "$p@$MARKET" --keep-data >/dev/null 2>&1 || true; done
  "$CLAUDE" plugin marketplace remove "$MARKET" >/dev/null 2>&1 || true
  out="$("$CLAUDE" plugin marketplace add "$DEST/$MARKET" 2>&1)" || { echo "$out"; return 1; }
  for p in $(installed_names); do
    out="$("$CLAUDE" plugin install "$p@$MARKET" 2>&1)" || { echo "$out"; return 1; }
  done
}

step "Installing"
if ! install_from; then
  echo "The install failed."
  rm -rf "$DEST/$MARKET"
  if [ -n "$OLD" ]; then
    mv "$OLD" "$DEST/$MARKET"
    if install_from >/dev/null 2>&1; then echo "The previous version is installed again; nothing changed."; else echo "The previous version could not be installed again either: run this script with the previous install folder."; fi
  fi
  exit 1
fi

# Keep the two most recent earlier versions, remove older ones.
ls -d "$DEST/$MARKET".old-* 2>/dev/null | sort -r | tail -n +3 | while read -r d; do rm -rf "$d"; done || true

step "Result"
LIST="$("$CLAUDE" plugin list 2>&1 || true)"
# Only the blocks of plugins from the devran marketplace: a header line (plugin@marketplace) opens a block, and the next
# header, of any marketplace, closes it, so other plugins' Version and Status lines are not attributed to ours.
printf '%s\n' "$LIST" | awk '/^[^A-Za-z0-9]*[A-Za-z0-9._-]+@[A-Za-z0-9._-]+ *$/ { show = ($0 ~ /@devran *$/) } show && (/@devran *$/ || /^ *(Version|Status|Error):/)' || true
if in_list casework "$(installed_names | tr '\n' ' ')" && printf '%s\n' "$LIST" | grep -A5 'casework@devran' | grep -qF 'infinity-authoring'; then
  echo
  echo "NOTE: casework is installed but cannot load yet. It needs Pega's Infinity Authoring plugin (infinity-authoring@Pega), which this package does not contain."
  echo "      Install and configure that plugin by following Pega's instructions, then restart Claude. See guides/casework-user-guide.md (section 4)."
  echo "      The other plugins are not affected."
fi
echo
echo "Done. Restart Claude (or start a new Claude Code session), then start requests with:"
for p in $SEL; do echo "  $(start_command "$p")"; done
echo "Guides: $DEST/$MARKET/guides"
