#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "macOS DMG builds require macOS." >&2
  exit 1
fi

ARCH="${ARCH:-$(go env GOARCH)}"
APP_NAME="NeuroForge"
OUT_DIR="$ROOT_DIR/build/macos"
DMG_PATH="$OUT_DIR/${APP_NAME}-${ARCH}.dmg"
STAGE_DIR="${TMPDIR:-/tmp}/neuroforge-dmg-stage-${ARCH}"
SIGN_IDENTITY="${SIGN_IDENTITY:--}"

export GOCACHE="${GOCACHE:-/tmp/neuroforge-gocache}"

if command -v wails >/dev/null 2>&1; then
  WAILS=(wails)
else
  WAILS=(go run github.com/wailsapp/wails/v2/cmd/wails@v2.10.1)
fi

echo "[1/4] Building Wails macOS app bundle..."
"${WAILS[@]}" build -platform "darwin/${ARCH}" -clean -o "$APP_NAME"

APP_PATH="$(find "$ROOT_DIR/build/bin" -maxdepth 1 -name '*.app' -print -quit)"
if [[ -z "$APP_PATH" || ! -d "$APP_PATH" ]]; then
  echo "Wails app bundle not found in build/bin." >&2
  exit 1
fi

echo "[2/4] Preparing DMG staging directory..."
rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR" "$OUT_DIR"
ditto --norsrc "$APP_PATH" "$STAGE_DIR/${APP_NAME}.app"
xattr -cr "$STAGE_DIR/${APP_NAME}.app" || true
codesign --force --deep --sign "$SIGN_IDENTITY" "$STAGE_DIR/${APP_NAME}.app"
codesign --verify --deep --strict --verbose=2 "$STAGE_DIR/${APP_NAME}.app"
ln -s /Applications "$STAGE_DIR/Applications"

echo "[3/4] Creating compressed DMG..."
rm -f "$DMG_PATH"
hdiutil create \
  -volname "$APP_NAME" \
  -srcfolder "$STAGE_DIR" \
  -ov \
  -format UDZO \
  "$DMG_PATH"

echo "[4/4] Done. Artifact:"
ls -lh "$DMG_PATH"
