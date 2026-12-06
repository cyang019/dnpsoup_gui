# dnpsoup_gui [In Development]

> A graphical interface for preparing and running [DNP](https://en.wikipedia.org/wiki/Dynamic_nuclear_polarization) simulations.

DNP Simulation inputs are separated into three categories:
  - Spin System
  - Pulse Sequence
  - Simulation Settings

Save the configuration as JSON for the command-line DNPSoup simulator, or run it
directly from the desktop app using a local DNPSoup executable.

#### Appearance

##### Spin system

![Spin editor, interactions, and 3D geometry for the CA-NOVEL example](resources/images/dnpsoup_page1.png)

##### Pulse sequence

![Radiation components, pulse sections, and sequence order for CA-NOVEL](resources/images/dnpsoup_page2.png)

##### Simulation settings

![Task, hardware, and sample settings for a 1D scan](resources/images/dnpsoup_page3.png)

#### Download

``` bash
git clone https://github.com/cyang019/dnpsoup_gui.git
```


#### Run in Development Mode

Download [Node.js](https://nodejs.org/en/download/) for your platform.

```cd``` into the dnpsoup_gui root directory.

``` bash
# install dependencies
npm install

# run the software with development tools at localhost:9080
npm run dev
```


#### Run a simulation

The macOS package includes the DNPSoup simulator. Load or edit a configuration,
choose a task under **Settings → Task Settings**, then click **Run**. Select
**Intensity** for a quick check of a spin system with an empty pulse sequence.
Use **Cancel Run** to stop a simulation or **Show in Folder** to find the
completed result and the JSON input used for that run.
After a successful run, the **Results** tab opens with the value or plot.
Use **Open Result File** there to view a result from a previous run.

For a development build or a custom simulator, click **Choose Executable** and
select your local `dnpsoup_exec`. The app remembers the selection. In a package
that includes DNPSoup, **Use Bundled Executable** clears that override.

#### Build the macOS distribution

With the Xcode Command Line Tools, CMake, and Node.js 22 installed, check out
DNPSoup beside this repo with its `matrix` submodule initialized. From the GUI
repo, run these commands.

```bash
npm ci --ignore-scripts
npm run build:mac
```

Set `DNPSOUP_SOURCE_DIR` if the DNPSoup checkout is elsewhere.
`npm run build:mac -- --dir` produces the app directory without a disk image.
The build packages the simulator and its libraries for the Mac running the build
and tests the executable inside the app. The DMG is in `build/`. Use the
`mac-arm64` image on Apple Silicon and the `mac-x64` image on Intel.

The **Package macOS** GitHub Actions workflow builds test DMGs for both
architectures against a pinned DNPSoup commit. For a public download, sign the app and bundled native
code with Developer ID, then notarize and staple the disk image before publishing
it. [Apple notarization guide](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution)

#### Build Setup

``` bash
# install dependencies
npm install

# serve with hot reload at localhost:9080
npm run dev

# build electron application for production
npm run build

# lint all JS/Vue component files in `src/`
npm run lint

```

---

This project was generated with [electron-vue](https://github.com/SimulatedGREG/electron-vue) using [vue-cli](https://github.com/vuejs/vue-cli). Documentation about the original structure can be found [here](https://simulatedgreg.gitbooks.io/electron-vue/content/index.html).
