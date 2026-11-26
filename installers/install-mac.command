#!/bin/bash
# Double-click (or run) to install or update the Devran plugins for Claude Code.
# Add plugin names to install only some, for example:  bash install.sh casework wiki-pages
bash "$(cd "$(dirname "$0")" && pwd)/install.sh" "$@"
echo; read -r -p "Press Enter to close."
