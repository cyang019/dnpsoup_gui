#!/usr/bin/env bash
set -euo pipefail

if [[ "$(uname -s)" != Darwin ]]; then
  echo 'The macOS package must be built on macOS.' >&2
  exit 1
fi

case "${1:-}" in
  '') target=dmg ;;
  --dir) target=dir ;;
  *) echo 'Usage: npm run build:mac -- [--dir]' >&2; exit 1 ;;
esac

cd "$(dirname "$0")/.."
gui_root="$PWD"
native_arch="$(uname -m)"
case "$native_arch" in
  arm64) electron_arch=arm64; app_dir=mac-arm64 ;;
  x86_64) electron_arch=x64; app_dir=mac ;;
  *) echo "Unsupported macOS architecture: $native_arch" >&2; exit 1 ;;
esac
# Package the pinned, signed and notarized DNPSoup release (package.json "dnpsoupEngine").
case "$electron_arch" in
  arm64) engine_platform=macos-arm64 ;;
  x64) engine_platform=macos-x86_64 ;;
esac
stage="$gui_root/build/native/stage/$electron_arch"
node scripts/fetch-engine.mjs "$engine_platform" "$stage"

./node_modules/.bin/electron-vite build
./node_modules/.bin/electron-builder --mac dir --"$electron_arch" --publish never

app_bundle="$gui_root/build/$app_dir/dnpsoup_gui.app"
bundled="$app_bundle/Contents/Resources/dnpsoup"
for component in dnpsoup_exec libdnpsoup_core.dylib libmatrix.dylib; do
  lipo "$bundled/$component" -verify_arch "$native_arch"
  otool -l "$bundled/$component" | awk '
    $1 == "cmd" && $2 == "LC_RPATH" {
      getline
      getline
      if ($2 != "@loader_path") invalid = 1
    }
    END { exit invalid }
  '
done

engine_version="$(node -p 'require("./package.json").dnpsoupEngine.version')"
# the release's Developer ID signature must survive packaging
for component in dnpsoup_exec libdnpsoup_core.dylib libmatrix.dylib; do
  codesign --verify --strict "$bundled/$component"
  signature="$(codesign -dv "$bundled/$component" 2>&1)"
  if [[ "$signature" != *$'\nTeamIdentifier=CW7G9KVBK5'* ]]; then
    echo "$component lost the DNPSoup release signature:" >&2
    echo "$signature" >&2
    exit 1
  fi
done
engine_banner="$("$bundled/dnpsoup_exec" --version)"
if [[ "$engine_banner" != "dnpsoup $engine_version "* ]]; then
  echo "Expected DNPSoup $engine_version, the app has: $engine_banner" >&2
  exit 1
fi

temp_dir="$(mktemp -d "${TMPDIR:-/tmp}/dnpsoup-bundle.XXXXXX")"
trap 'rm -rf "$temp_dir"' EXIT
# a short Intensity run (electron and one proton) must give a finite number
cat > "$temp_dir/smoke.json" <<'JSON'
{
  "spinsys": {
    "euler": {"alpha": 0, "beta": 0, "gamma": 0},
    "spins": {
      "1": {"type": "e", "x": 0, "y": 0, "z": 0, "t1": 0.001, "t2": 0.000001},
      "2": {"type": "H", "x": 3, "y": 3, "z": 5, "t1": 1, "t2": 0.001}
    },
    "interactions": [
      {"name": "shielding", "entries": {"id": 1, "x": 2.00252, "y": 2.00252, "z": 2.00252,
        "euler": {"alpha": 0, "beta": 0, "gamma": 0}}},
      {"name": "hyperfine", "entries": {"id1": 1, "id2": 2}}
    ],
    "irradiation": ["e"]
  },
  "pulseseq": {
    "increment": 1e-9,
    "components": {"mw": {"e": {"frequency": 1e6, "phase": 0, "offset": null}}},
    "sections": {"drive": {"type": "Pulse", "size": 8, "names": ["mw"]}},
    "sequence": ["drive"]
  },
  "settings": {
    "task": "Intensity",
    "acq": "H",
    "Magnet": {"b0": 9.34},
    "Gyrotron": {"em_frequency": 263e9},
    "Probe": {"mas_frequency": 0, "temperature": 100}
  }
}
JSON
"$bundled/dnpsoup_exec" "$temp_dir/smoke.json" "$temp_dir/smoke.result" > /dev/null
grep -Eq '^[-+]?[0-9]+(\.[0-9]+)?([eE][-+]?[0-9]+)?$' "$temp_dir/smoke.result"
echo "Bundled DNPSoup $engine_version passed the smoke test."

if [[ "$target" == dmg ]]; then
  # Use the system tool so packaging works without the legacy builder's Perl modules.
  image_contents="$temp_dir/image"
  mkdir "$image_contents"
  ditto "$app_bundle" "$image_contents/dnpsoup_gui.app"
  ln -s /Applications "$image_contents/Applications"
  version="$(node -p 'require("./package.json").version')"
  image="dnpsoup_gui-${version}-mac-${electron_arch}.dmg"
  hdiutil create -fs HFS+ -format UDZO -volname DNPSoup -srcfolder "$image_contents" "$temp_dir/$image"
  mv -f "$temp_dir/$image" "$gui_root/build/$image"
  echo "Created build/$image"
fi
