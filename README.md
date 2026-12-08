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

The macOS package includes the DNPSoup simulator. Load or edit a configuration,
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

#### Build the macOS distribution

With the Xcode Command Line Tools and Node.js 22 installed, run these commands
from the GUI repo.

```bash
npm ci --ignore-scripts
npm run build:mac
```

The build downloads the DNPSoup release pinned in `package.json` (`dnpsoupEngine`)
for the Mac running the build, checks its SHA-256 and packages it. That release is
signed with Developer ID and notarized. The build checks that the packaged engine
keeps that signature and runs a short simulation with it. To package a newer
engine, update the version and the macOS checksums from the release's `SHA256SUMS`.
`npm run build:mac -- --dir` produces the app directory without a disk image.
The DMG is in `build/`. Use the `mac-arm64` image on Apple Silicon and the
`mac-x64` image on Intel.

The **Package macOS** GitHub Actions workflow builds test DMGs for both
architectures. For a public download, sign the app with Developer ID, then
notarize and staple the disk image before publishing it. [Apple notarization guide](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution)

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
