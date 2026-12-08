#!/usr/bin/env bash
# Packages the app for the Mac running the build, with the pinned DNPSoup release.
#
# usage: npm run build:mac -- [--dir]
#
# Unsigned by default. Set DNPSOUP_SIGN_IDENTITY to a "Developer ID Application"
# identity in a keychain to sign the app and the disk image. With
# APPLE_API_KEY_PATH, APPLE_API_KEY_ID and APPLE_API_ISSUER_ID also set, the
# disk image is notarized and stapled; NOTARY_TIMEOUT (default 2h) bounds the wait.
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
  arm64) electron_arch=arm64; app_dir=mac-arm64; engine_platform=macos-arm64 ;;
  x86_64) electron_arch=x64; app_dir=mac; engine_platform=macos-x86_64 ;;
  *) echo "Unsupported macOS architecture: $native_arch" >&2; exit 1 ;;
esac
identity="${DNPSOUP_SIGN_IDENTITY:-}"
if [[ -n "${APPLE_API_KEY_PATH:-}" && -z "$identity" ]]; then
  echo 'Notarizing needs DNPSOUP_SIGN_IDENTITY.' >&2
  exit 1
fi

# Package the pinned, signed and notarized DNPSoup release (package.json "dnpsoupEngine").
stage="$gui_root/build/native/stage/$electron_arch"
node scripts/fetch-engine.mjs "$engine_platform" "$stage"

./node_modules/.bin/electron-vite build
if [[ -n "$identity" ]]; then
  # electron-builder takes the name without the certificate kind
  export CSC_NAME="${identity#Developer ID Application: }"
  export CSC_IDENTITY_AUTO_DISCOVERY=true
else
  unset CSC_NAME CSC_LINK
  export CSC_IDENTITY_AUTO_DISCOVERY=false
fi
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
  # signed by the DNPSoup release, or again with the same Developer ID with the app
  codesign --verify --strict "$bundled/$component"
  signature="$(codesign -dv "$bundled/$component" 2>&1)"
  if [[ "$signature" != *$'\nTeamIdentifier=CW7G9KVBK5'* ]]; then
    echo "$component lost the DNPSoup release signature:" >&2
    echo "$signature" >&2
    exit 1
  fi
done
bash scripts/smoke-engine.sh "$bundled/dnpsoup_exec"
if [[ -n "$identity" ]]; then
  codesign --verify --deep --strict "$app_bundle"
  echo "Signed the app as $identity."
fi

if [[ "$target" == dmg ]]; then
  temp_dir="$(mktemp -d "${TMPDIR:-/tmp}/dnpsoup-dmg.XXXXXX")"
  trap 'rm -rf "$temp_dir"' EXIT
  # Use the system tool so packaging works without the legacy builder's Perl modules.
  image_contents="$temp_dir/image"
  mkdir "$image_contents"
  ditto "$app_bundle" "$image_contents/dnpsoup_gui.app"
  ln -s /Applications "$image_contents/Applications"
  version="$(node -p 'require("./package.json").version')"
  image="dnpsoup_gui-${version}-mac-${electron_arch}.dmg"
  hdiutil create -fs HFS+ -format UDZO -volname DNPSoup -srcfolder "$image_contents" "$temp_dir/$image"
  if [[ -n "$identity" ]]; then
    codesign --sign "$identity" --timestamp "$temp_dir/$image"
  fi
  if [[ -n "${APPLE_API_KEY_PATH:-}" ]]; then
    notary_auth=(--key "$APPLE_API_KEY_PATH" --key-id "$APPLE_API_KEY_ID" --issuer "$APPLE_API_ISSUER_ID")
    submission="$(xcrun notarytool submit "$temp_dir/$image" "${notary_auth[@]}" --output-format json \
      | node -pe 'JSON.parse(require("fs").readFileSync(0, "utf8")).id')"
    echo "Submitted $image for notarization: $submission"
    xcrun notarytool wait "$submission" "${notary_auth[@]}" --timeout "${NOTARY_TIMEOUT:-2h}" || true
    status="$(xcrun notarytool info "$submission" "${notary_auth[@]}" --output-format json \
      | node -pe 'JSON.parse(require("fs").readFileSync(0, "utf8")).status')"
    if [[ "$status" != Accepted ]]; then
      echo "Notarization of $image is $status (submission $submission)." >&2
      [[ "$status" == Invalid ]] && xcrun notarytool log "$submission" "${notary_auth[@]}" >&2
      exit 1
    fi
    xcrun stapler staple "$temp_dir/$image"
    spctl --assess --type open --context context:primary-signature -v "$temp_dir/$image"
    echo "Notarized and stapled $image."
  fi
  mv -f "$temp_dir/$image" "$gui_root/build/$image"
  echo "Created build/$image"
fi
