#!/usr/bin/env bash
# Checks a packaged DNPSoup executable: it reports the version pinned in
# package.json ("dnpsoupEngine") and a short Intensity run (an electron and one
# proton) gives a finite number.
#
# usage: scripts/smoke-engine.sh <dnpsoup_exec>
set -euo pipefail

exec_path=$1
cd "$(dirname "$0")/.."
engine_version="$(node -p 'require("./package.json").dnpsoupEngine.version')"
engine_banner="$("$exec_path" --version | tr -d '\r')"
if [[ "$engine_banner" != "dnpsoup $engine_version "* ]]; then
  echo "Expected DNPSoup $engine_version, the app has: $engine_banner" >&2
  exit 1
fi

temp_dir="$(mktemp -d "${TMPDIR:-/tmp}/dnpsoup-smoke.XXXXXX")"
trap 'rm -rf "$temp_dir"' EXIT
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
"$exec_path" "$temp_dir/smoke.json" "$temp_dir/smoke.result" > /dev/null
if ! tr -d '\r' < "$temp_dir/smoke.result" | grep -Eq '^[-+]?[0-9]+(\.[0-9]+)?([eE][-+]?[0-9]+)?$'; then
  echo 'The packaged DNPSoup did not give a finite intensity:' >&2
  cat "$temp_dir/smoke.result" >&2
  exit 1
fi
echo "Bundled DNPSoup $engine_version passed the smoke test."
