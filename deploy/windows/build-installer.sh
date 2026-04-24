#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

mkdir -p build/windows

echo "[1/3] Building Windows application executable for installer payload..."
GOOS=windows GOARCH=amd64 go build -ldflags="-H=windowsgui" -o build/windows/neuroforge.exe .

echo "[2/3] Building NSIS installer..."
cd deploy/windows
makensis neuroforge.nsi

if [[ ! -f NeuroForgeSetup.exe ]]; then
  echo "Installer output not found: deploy/windows/NeuroForgeSetup.exe" >&2
  exit 1
fi

cd "$ROOT_DIR"
cp deploy/windows/NeuroForgeSetup.exe build/windows/NeuroForgeSetup.exe

echo "[3/3] Done. Artifacts:"
ls -lh build/windows/NeuroForgeSetup.exe
echo "Internal payload executable:"
ls -lh build/windows/neuroforge.exe
