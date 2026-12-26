#!/usr/bin/env bash
set -euo pipefail

# Add images/videos to a gallery folder and rebuild the site.
# Usage:
#   ./scripts/gallery.sh <folder-name> <file1> [file2 ...]
#   ./scripts/gallery.sh --no-build <folder-name> <file1> [file2 ...]

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NO_BUILD=0

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" || $# -lt 2 ]]; then
  cat <<'EOF'
Usage:
  scripts/gallery.sh [--no-build] <folder-name> <file1> [file2 ...]

Examples:
  scripts/gallery.sh austria-trip ~/Pictures/alps.jpg ~/Videos/train.mp4
  scripts/gallery.sh --no-build sketches ~/Downloads/page1.png

Files are copied into src/gallery/<folder-name>/ and published at /gallery/<folder-name>/.
EOF
  exit 0
fi

if [[ "$1" == "--no-build" ]]; then
  NO_BUILD=1
  shift
fi

FOLDER_RAW="$1"
shift

FOLDER_SLUG="$(echo "$FOLDER_RAW" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//')"
if [[ -z "$FOLDER_SLUG" ]]; then
  echo "Error: folder name cannot be empty." >&2
  exit 1
fi

DEST="$REPO_ROOT/src/gallery/$FOLDER_SLUG"
mkdir -p "$DEST"

COPIED=0
for file in "$@"; do
  if [[ ! -f "$file" ]]; then
    echo "Skipping missing file: $file" >&2
    continue
  fi
  cp -v "$file" "$DEST/"
  COPIED=$((COPIED + 1))
done

if [[ "$COPIED" -eq 0 ]]; then
  echo "No files were copied." >&2
  exit 1
fi

echo "Added $COPIED file(s) to src/gallery/$FOLDER_SLUG/"

if [[ "$NO_BUILD" -eq 0 ]]; then
  (cd "$REPO_ROOT" && npm run build)
fi
