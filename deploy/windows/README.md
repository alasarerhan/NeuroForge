# Windows Packaging

## Output
- `NeuroForgeSetup.exe`: Windows installer for end users.
- `neuroforge.exe`: Internal installer payload only. Do not distribute this as the user-facing package.

## Build
1. Build frontend desktop assets: `cd frontend && npm run build:desktop`
2. Build the internal installer payload from repo root:
   - `GOOS=windows GOARCH=amd64 go build -ldflags="-H=windowsgui" -o build/windows/neuroforge.exe .`
3. Build installer:
   - `cd deploy/windows && makensis neuroforge.nsi`
   - output: `deploy/windows/NeuroForgeSetup.exe`

### One-command build
- `deploy/windows/build-installer.sh`
- outputs:
  - `build/windows/NeuroForgeSetup.exe`
  - `build/windows/neuroforge.exe` as internal payload for the installer

## Installer
- Use `deploy/windows/neuroforge.nsi` with NSIS to create installer.
- Distribute `NeuroForgeSetup.exe`, not the raw `.exe`.
- Installer ships the application executable into `Program Files` and creates:
  - Desktop shortcut
  - Start Menu shortcut
  - Auto-start entry (`HKCU\Software\Microsoft\Windows\CurrentVersion\Run\NeuroForge`)
  - Apps & Features uninstall registration

This means users install once and launch NeuroForge like a normal Windows application.

## Uninstall behavior
- Uninstall entry appears in Windows "Apps & Features / Programs and Features".
- Uninstall removes:
  - app executable
  - desktop/start-menu shortcuts
  - auto-start registry entry
