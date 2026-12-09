#!/bin/sh
# A pre-commit hook bemásolása a .git/hooks mappába. A repo gyökeréből egyszer kell lefuttatni.
set -eu
ROOT=$(git rev-parse --show-toplevel)
SRC="$ROOT/fazis-4-allianz-loop/hookok/pre-commit"
DEST="$ROOT/.git/hooks/pre-commit"
mkdir -p "$ROOT/.git/hooks"
chmod +x "$SRC"
if [ -f "$DEST" ] && grep -q "adr-figyelmeztetes.ts" "$DEST"; then
  echo "Már telepítve van: $DEST"
  exit 0
fi
if [ -f "$DEST" ]; then
  printf '\n# fazis-4 ADR figyelmeztetés\nsh "%s" || true\n' "$SRC" >> "$DEST"
  echo "Hozzáfűzve a meglévő hookhoz: $DEST"
else
  cp "$SRC" "$DEST"
  echo "Telepítve: $DEST"
fi
chmod +x "$DEST"
