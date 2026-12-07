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
native_source="${DNPSOUP_SOURCE_DIR:-../dnpsoup}"
if [[ ! -f "$native_source/CMakeLists.txt" || ! -f "$native_source/matrix/matrix_impl/CMakeLists.txt" ]]; then
  echo 'Set DNPSOUP_SOURCE_DIR to a dnpsoup checkout with the matrix submodule initialized.' >&2
  exit 1
fi
native_source="$(cd "$native_source" && pwd)"
native_build="$gui_root/build/native/macos-$electron_arch"
stage="$gui_root/build/native/stage/$electron_arch"
sdk_path="$(xcrun --sdk macosx --show-sdk-path)"
veclib_headers="$sdk_path/System/Library/Frameworks/Accelerate.framework/Frameworks/vecLib.framework/Headers"

cmake -S "$native_source" -B "$native_build" \
  -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTS=OFF \
  -DCMAKE_OSX_ARCHITECTURES="$native_arch" -DCMAKE_OSX_DEPLOYMENT_TARGET=12.0 \
  -DCMAKE_OSX_SYSROOT="$sdk_path" -DBLA_VENDOR=Apple \
  -DCBLAS_INCLUDE_DIRS="$veclib_headers" -DCLAPACK_INCLUDE_DIRS="$veclib_headers" \
  -DHAVE_CLAPACK=OFF -DHAVE_LAPACKE=OFF \
  -DCMAKE_BUILD_WITH_INSTALL_RPATH=ON -DCMAKE_INSTALL_RPATH=@loader_path
cmake --build "$native_build" --target dnpsoup_exec --parallel "${CMAKE_BUILD_PARALLEL_LEVEL:-4}"

mkdir -p "$stage"
cp "$native_build/dnpsoup_cli/dnpsoup_exec" \
  "$native_build/dnpsoup_impl/libdnpsoup_core.dylib" \
  "$native_build/matrix/matrix_impl/libmatrix.dylib" "$stage/"
cp "$native_source/LICENSE" "$stage/LICENSE-dnpsoup.txt"
cp "$native_source/matrix/LICENSE" "$stage/LICENSE-matrix.txt"

node --openssl-legacy-provider .electron-vue/build.js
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

temp_dir="$(mktemp -d "${TMPDIR:-/tmp}/dnpsoup-bundle.XXXXXX")"
trap 'rm -rf "$temp_dir"' EXIT
cmake "-DDNPSOUP_EXEC=$bundled/dnpsoup_exec" "-DTEST_DIR=$temp_dir/simulation test" \
  -P "$native_source/tests/test_cli.cmake"
echo 'Bundled DNPSoup passed the CLI smoke test.'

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
