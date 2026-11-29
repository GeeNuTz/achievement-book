#!/usr/bin/env bash
# Copies the bridge extension to a folder Brave's flatpak sandbox can read.
# Brave has no home access, so it cannot load the folder from the workspace.
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-$HOME/Downloads/achievement-book-extension}"
mkdir -p "$DEST"
cp -f "$HERE"/extension/* "$DEST"/
echo "copied to $DEST"
echo "reload it in brave://extensions (⟳ on the Achievement Book card)"
