# macOS Packaging

## Output
- `NeuroForge.app`: Wails macOS application bundle
- `NeuroForge-<arch>.dmg`: drag-to-Applications installer image

## Build
From the repo root:

```bash
deploy/macos/build-dmg.sh
```

Default output on Apple Silicon:

```text
build/macos/NeuroForge-arm64.dmg
```

To build Intel on an Intel Mac:

```bash
ARCH=amd64 deploy/macos/build-dmg.sh
```

## Requirements
- macOS
- Go
- Node/NPM
- Wails CLI in `PATH`, or network access so the script can run `go run github.com/wailsapp/wails/v2/cmd/wails@v2.10.1`

## Notes
- By default, the `.app` is ad-hoc signed so local macOS launches can validate the bundle signature.
- The DMG is not Apple-notarized. For external distribution without Gatekeeper warnings, build with `SIGN_IDENTITY="Developer ID Application: ..."` and notarize the `.app`/`.dmg` with an Apple Developer account.
- Website blocking on macOS edits `/etc/hosts`, so the app must be granted permission or run with sufficient privileges for full blocker enforcement.
