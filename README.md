# dnpsoup-gui

> A desktop app for preparing and running [DNP](https://en.wikipedia.org/wiki/Dynamic_nuclear_polarization) simulations with [DNPSOUP](https://github.com/cyang019/dnpsoup).

Describe a simulation in three tabs (**Spin System**, **Pulse Sequence** and
**Settings**), click **Run**, and see the result in the **Results** tab. The app
includes the DNPSOUP engine. It saves and opens the same JSON input files as the
command-line engine `dnpsoup_exec` and the Python SDK
[dnpsoup-python](https://github.com/cyang019/dnpsoup-python), which is the better
fit for scripted sweeps and analysis in Jupyter.

## Install

Download the app from the [latest release](https://github.com/cyang019/dnpsoup-gui/releases/latest):

- **macOS 12 or later:** open `dnpsoup_gui-<version>-mac-arm64.dmg` on Apple silicon
  or `dnpsoup_gui-<version>-mac-x64.dmg` on Intel, and drag the app to Applications.
  The app is signed and notarized by Apple.
- **64-bit Windows 10 or later:** run `dnpsoup_gui-<version>-win-x64-setup.exe`. It
  installs for the current user and needs no administrator rights. The installer is
  not code-signed yet, so SmartScreen may warn the first time: choose **More info →
  Run anyway**.

`SHA256SUMS` on the release lists the checksum of each download.

## Run a simulation

1. Open an input with **Load from File**, or build one in the **Spin System**,
   **Pulse Sequence** and **Settings** tabs. **Reset** starts over.
2. Choose a task under **Settings → Task settings**. **Intensity** is the quickest
   check; field profiles and buildups can take much longer.
3. Click **Run**. **Cancel** stops the simulation.
4. When it finishes, the **Results** tab shows the value or plot. **Show in Folder**
   opens the folder with the result and the exact JSON input of that run, and
   **Open Result File…** in the Results tab views a result from an earlier run.

**Save to File** and **Run** first check the input against the DNPSOUP input schema,
shared with the engine and [dnpsoup-python](https://github.com/cyang019/dnpsoup-python),
and against the rules the schema cannot express (references between spins, pulses
and settings; scan ranges). If anything is wrong, they list the problems above the
status bar and neither write nor run the file. **Load from File** opens a file even when
it has problems and lists them, including anything the editor cannot keep.

The status bar shows which engine runs: **Bundled simulator**, or **Custom simulator**
after you pick your own `dnpsoup_exec` (for example a development build of
[dnpsoup](https://github.com/cyang019/dnpsoup)) with **Choose Executable**. The app
remembers that choice; **Use Bundled** switches back.

## Screenshots

### Spin system

![Spin editor, interactions, and 3D geometry for the CA-NOVEL example](resources/images/spin-system-blue.png)

### Pulse sequence

![Radiation components, pulse sections, and sequence order for CA-NOVEL](resources/images/pulse-sequence-blue.png)

### Simulation settings

![Task, hardware, and sample settings for a 1D scan](resources/images/simulation-settings-blue.png)

## Development

### Run from source

Use [Node.js 22](https://nodejs.org/en/download/).

```bash
git clone https://github.com/cyang019/dnpsoup-gui.git
cd dnpsoup-gui
npm ci --ignore-scripts
npm rebuild electron
npm run dev
```

`npm ci --ignore-scripts` installs the dependencies without running their install
scripts; `npm rebuild electron` then downloads Electron itself. `npm run dev` opens the
app and reloads it as you save. A development run has no bundled engine: use
**Choose Executable** to pick a `dnpsoup_exec`, for example from a
[dnpsoup release](https://github.com/cyang019/dnpsoup/releases). `npm run build` writes
the production build to `out/`.

### Run tests and checks

```bash
npm test
npm run typecheck
npm run lint
```

`npm test` opens every complete input in DNPSOUP's `examples/` (a sibling `../dnpsoup`
checkout, or `DNPSOUP_EXAMPLES`) and checks that each saves with all its values. It also
checks that `schema/` matches dnpsoup-python's (a sibling `../dnpsoup-python` checkout,
or `DNPSOUP_PYTHON_SCHEMA`). After updating `schema/`, run `npm run schema:types`; see
[schema/README.md](schema/README.md).

### Build the packages

Both builds download the DNPSOUP engine release pinned in `package.json`
(`dnpsoupEngine`), refuse it if its SHA-256 doesn't match, and package it. They then
check that the packaged engine reports the pinned version and runs a short simulation.
To package a newer engine, update the version and the checksums from that release's
`SHA256SUMS`.

On macOS, with the Xcode Command Line Tools and Node.js 22:

```bash
npm ci --ignore-scripts
npm run build:mac
```

The DMG for the Mac running the build is in `build/`; `npm run build:mac -- --dir`
builds only the app folder. The build is unsigned unless you set
`DNPSOUP_SIGN_IDENTITY` to a `Developer ID Application` identity in your keychain; then
it signs the app and the DMG (macOS asks once per binary unless you choose **Always
Allow**). With `APPLE_API_KEY_PATH`, `APPLE_API_KEY_ID` and `APPLE_API_ISSUER_ID` also
set, it notarizes and staples the DMG.

On Windows, with Node.js 22 and Git Bash:

```bash
npm ci --ignore-scripts
npm run build:win
```

The installer is `build/dnpsoup_gui-<version>-win-x64-setup.exe`.

### Release

The **Release** GitHub Actions workflow runs the checks, then builds both DMGs and the
Windows installer. On pull requests they are unsigned test builds, kept as artifacts of
the run.

1. Set `version` in `package.json` and merge to `main`.
2. Optional: run the **Release** workflow by hand on `main` with **sign** checked. It
   signs and notarizes the DMGs without publishing, to check signing before tagging.
3. Tag the release:

   ```bash
   git fetch origin
   git tag -a v<version> -m "dnpsoup-gui <version>" origin/main
   git push origin v<version>
   ```

4. Approve the `release` environment when the macOS jobs wait for it. The workflow then
   signs, notarizes and staples the DMGs and publishes them, the installer and
   `SHA256SUMS` as a GitHub Release.

The tag must match `package.json`, or the run stops before building. The `release`
environment holds the same Apple secrets as DNPSOUP's: `MACOS_CERTIFICATE_P12`
(base64), `MACOS_CERTIFICATE_PASSWORD`, `APPLE_API_KEY_P8`, `APPLE_API_KEY_ID` and
`APPLE_API_ISSUER_ID`.

---

Built with [Electron](https://www.electronjs.org/), [Vue 3](https://vuejs.org/) and
[electron-vite](https://electron-vite.org/). The main process (`src/main`), the preload
bridge (`src/preload`) and the input-file code (`src/renderer/simulation-config.ts`, `src/shared`) are
TypeScript, with [Ajv](https://ajv.js.org/) for the schema; tests use [Vitest](https://vitest.dev/).
