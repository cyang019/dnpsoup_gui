#!/usr/bin/env bash
# Packages the 64-bit Windows installer with the pinned DNPSoup release.
# Run in Git Bash on Windows.
#
# usage: npm run build:win
#
# The installer is unsigned, so SmartScreen warns the first time it runs.
set -euo pipefail

case "$(uname -s)" in
  MINGW*|MSYS*|CYGWIN*) ;;
  *) echo 'The Windows installer must be built on Windows (Git Bash).' >&2; exit 1 ;;
esac

cd "$(dirname "$0")/.."
node scripts/fetch-engine.mjs windows-x86_64 build/native/stage/x64

./node_modules/.bin/electron-vite build
./node_modules/.bin/electron-builder --win nsis --x64 --publish never

bash scripts/smoke-engine.sh build/win-unpacked/resources/dnpsoup/dnpsoup_exec.exe
version="$(node -p 'require("./package.json").version')"
installer="build/dnpsoup_gui-${version}-win-x64-setup.exe"
if [[ ! -f "$installer" ]]; then
  echo "electron-builder did not create $installer" >&2
  exit 1
fi
echo "Created $installer"
