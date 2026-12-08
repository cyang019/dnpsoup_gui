# dnpsoup-gui

> A graphical interface for preparing and running [DNP](https://en.wikipedia.org/wiki/Dynamic_nuclear_polarization) simulations.

DNP Simulation inputs are separated into three categories:
  - Spin System
  - Pulse Sequence
  - Simulation Settings

Save the configuration as JSON for the command-line DNPSoup simulator, or run it
directly from the desktop app using a local DNPSoup executable.

#### Appearance

##### Spin system

![Spin editor, interactions, and 3D geometry for the CA-NOVEL example](resources/images/spin-system-blue.png)

##### Pulse sequence

![Radiation components, pulse sections, and sequence order for CA-NOVEL](resources/images/pulse-sequence-blue.png)

##### Simulation settings

![Task, hardware, and sample settings for a 1D scan](resources/images/simulation-settings-blue.png)

#### Install

Download the app from the [latest release](https://github.com/cyang019/dnpsoup-gui/releases/latest).
It includes the DNPSoup simulator.

- **macOS 12 or later:** open `dnpsoup_gui-<version>-mac-arm64.dmg` on Apple silicon
  or `dnpsoup_gui-<version>-mac-x64.dmg` on Intel, and drag the app to Applications.
  The app is signed and notarized.
- **64-bit Windows 10 or later:** run `dnpsoup_gui-<version>-win-x64-setup.exe`. It
  installs for the current user and needs no administrator rights. The installer is
  not code-signed yet, so SmartScreen may warn the first time: choose **More info →
  Run anyway**.

`SHA256SUMS` on the release lists the checksum of each download.

#### Develop from source

Use [Node.js 22](https://nodejs.org/en/download/).

```bash
git clone https://github.com/cyang019/dnpsoup-gui.git
cd dnpsoup-gui
npm ci --ignore-scripts
npm rebuild electron
npm run dev
```

`npm run dev` starts the Vite dev server and opens the desktop app; edits reload as you save.
`npm run build` writes the production build to `out/`.

#### Run a simulation

The macOS and Windows packages include the DNPSoup simulator. Load or edit a configuration,
choose a task under **Settings → Task Settings**, then click **Run**. Select
**Intensity** for a quick check of a spin system with an empty pulse sequence.
Use **Cancel Run** to stop a simulation or **Show in Folder** to find the
completed result and the JSON input used for that run.
After a successful run, the **Results** tab opens with the value or plot.
Use **Open Result File** there to view a result from a previous run.

Save and Run check the input against the DNPSOUP input schema shared with the
simulator and [dnpsoup-python](https://github.com/cyang019/dnpsoup-python), plus the rules
the schema cannot express (references between spins, pulses and settings; scan
ranges). If anything is wrong, they list the problems above the status bar and do
not write or run the file. **Load** opens a file even when it has problems and lists
them, including anything the editor cannot keep.

For a development build or a custom simulator, click **Choose Executable** and
select your local `dnpsoup_exec`. The app remembers the selection. In a package
that includes DNPSoup, **Use Bundled Executable** clears that override.

#### Build the packages

The build downloads the DNPSoup release pinned in `package.json` (`dnpsoupEngine`)
for the platform, checks its SHA-256 and packages it. It then checks the packaged
engine reports that version and runs a short simulation with it. To package a newer
engine, update the version and the checksums from the release's `SHA256SUMS`.

On macOS, with the Xcode Command Line Tools and Node.js 22 installed:

```bash
npm ci --ignore-scripts
npm run build:mac
```

This packages the app for the Mac running the build: the DMG is in `build/`.
`npm run build:mac -- --dir` produces the app directory without a disk image.
The engine release is signed with Developer ID and notarized, and the build
checks the packaged engine keeps that signature. To sign the app and the DMG,
set `DNPSOUP_SIGN_IDENTITY` to a `Developer ID Application` identity in your
keychain; with `APPLE_API_KEY_PATH`, `APPLE_API_KEY_ID` and `APPLE_API_ISSUER_ID`
also set, the build notarizes and staples the DMG.

On Windows, with Node.js 22 and Git Bash:

```bash
npm ci --ignore-scripts
npm run build:win
```

The installer is `build/dnpsoup_gui-<version>-win-x64-setup.exe`.

#### Release

The **Release** GitHub Actions workflow runs the checks, then builds both DMGs and
the Windows installer. On pull requests the packages are unsigned test builds, kept
as workflow artifacts. To release, set `version` in `package.json`, merge, then tag:

```bash
git fetch origin
git tag -a v0.1.0 -m "dnpsoup-gui 0.1.0" origin/main
git push origin v0.1.0
```

The tag must match `package.json`. The workflow signs, notarizes and staples the
DMGs in the `release` environment, then publishes the DMGs, the installer and
`SHA256SUMS` as a GitHub Release. The `release` environment holds the same Apple
secrets as DNPSoup's: `MACOS_CERTIFICATE_P12` (base64), `MACOS_CERTIFICATE_PASSWORD`,
`APPLE_API_KEY_P8`, `APPLE_API_KEY_ID` and `APPLE_API_ISSUER_ID`. Running the
workflow by hand with **sign** checked signs and notarizes without releasing.

#### Run tests and checks

```bash
npm test
npm run typecheck
npm run lint
```

`npm test` opens every complete input in DNPSoup's `examples/` (a sibling checkout,
or `DNPSOUP_EXAMPLES`) and checks that each saves with all its values. It also checks
that `schema/` matches dnpsoup-python's (a sibling checkout, or `DNPSOUP_PYTHON_SCHEMA`).
After updating `schema/`, run `npm run schema:types`; see [schema/README.md](schema/README.md).

---

Built with [Electron](https://www.electronjs.org/), [Vue 3](https://vuejs.org/) and
[electron-vite](https://electron-vite.org/). The main process (`src/main`), the preload
bridge (`src/preload`) and the input-file code (`src/renderer/simulation-config.ts`, `src/shared`) are
TypeScript, with [Ajv](https://ajv.js.org/) for the schema; tests use [Vitest](https://vitest.dev/).
