<template>
  <div id="control-area">
    <header class="app-bar">
      <div class="app-bar-inner">
        <div class="app-brand">
          <span class="brand-mark" aria-hidden="true"><i class="fas fa-atom"></i></span>
          <span>DNPSoup</span>
        </div>
        <div class="file-actions" role="group" aria-label="Configuration">
          <button class="btn btn-sm toolbar-button" :disabled="runActive" @click="loadFromFileClicked">
            <i class="far fa-folder-open" aria-hidden="true"></i> Load<span class="file-label"> from File</span>
          </button>
          <div ref="examplesMenu" class="examples-menu" @keydown.esc="examplesOpen = false" @focusout="examplesFocusOut">
            <button class="btn btn-sm toolbar-button" :disabled="runActive" aria-haspopup="true"
              :aria-expanded="examplesOpen" aria-controls="examples-list" @click="examplesOpen = !examplesOpen">
              <i class="fas fa-flask" aria-hidden="true"></i> Examples
              <i class="fas fa-caret-down" aria-hidden="true"></i>
            </button>
            <ul v-if="examplesOpen" id="examples-list" class="examples-list" aria-label="Example inputs">
              <li v-for="example in examples" :key="example.source">
                <button type="button" class="example-item" @click="openExample(example)">
                  <strong>{{ example.title }}</strong>
                  <span>{{ example.description }}</span>
                </button>
              </li>
            </ul>
          </div>
          <button class="btn btn-sm toolbar-button" @click="saveToFileClicked">
            <i class="far fa-save" aria-hidden="true"></i> Save<span class="file-label"> to File</span>
          </button>
          <button class="btn btn-sm toolbar-button" :disabled="runActive" @click="resetClicked">
            <i class="fas fa-undo-alt" aria-hidden="true"></i> Reset
          </button>
        </div>
        <div class="run-actions" role="group" aria-label="Simulation">
          <button v-if="runActive" class="btn btn-sm toolbar-button"
            :disabled="runStatus === 'cancelling'" @click="cancelRun">
            Cancel
          </button>
          <button class="btn btn-sm run-button" :disabled="runActive || choosingExecutable" @click="runClicked">
            <i :class="runActive ? 'fas fa-circle-notch fa-spin' : 'fas fa-play'" aria-hidden="true"></i>
            {{ runActive ? 'Running…' : 'Run' }}
          </button>
        </div>
      </div>
    </header>

    <slot/>

    <footer class="run-footer">
      <div class="run-footer-inner">
        <section v-if="problems.length" class="input-problems" role="alert" aria-labelledby="input-problems-title">
          <div class="input-problems-header">
            <strong id="input-problems-title">{{ problemsTitle }}</strong>
            <div>
              <button v-if="problemsCheckable" class="btn btn-sm footer-button" @click="checkInput">Check again</button>
              <button class="btn btn-sm footer-button" aria-label="Dismiss problems" @click="clearProblems">
                <i class="fas fa-times" aria-hidden="true"></i>
              </button>
            </div>
          </div>
          <ul class="input-problems-list">
            <li v-for="problem in problems" :key="problem">{{ problem }}</li>
          </ul>
        </section>
        <details v-if="runLog" class="run-log-details" open>
          <summary>Simulation log</summary>
          <pre ref="simulationLog" class="simulation-log" tabindex="0">{{ runLog }}</pre>
        </details>
        <div class="run-footer-row">
          <div class="run-state" role="status" aria-live="polite">
            <span class="status-dot" :class="runStatus" aria-hidden="true"></span>
            <span v-if="runError" class="simulation-error text-danger">{{ runError }}</span>
            <strong v-else-if="runStatus === 'running'">Running simulation</strong>
            <strong v-else-if="runStatus === 'cancelling'">Cancelling simulation</strong>
            <strong v-else-if="runStatus === 'cancelled'">Simulation cancelled</strong>
            <strong v-else-if="runStatus === 'completed'">Simulation completed</strong>
            <span v-else-if="!simulation.task.name || simulation.task.name === 'Default'">Choose a simulation task in Settings</span>
            <span v-else>Ready</span>
            <button v-if="resultPath" class="btn btn-sm footer-button" :title="resultPath" @click="showResult">
              Show in Folder
            </button>
          </div>
          <div class="runtime">
            <small class="simulation-path" :title="executable">
              {{ executable ? (executable === bundledExecutable ? 'Bundled simulator' : 'Custom simulator') : 'No simulator selected' }}
            </small>
            <button class="btn btn-sm footer-button" :disabled="runActive || choosingExecutable" @click="chooseExecutable">
              Choose Executable
            </button>
            <button v-if="bundledExecutable && executable !== bundledExecutable"
              class="btn btn-sm footer-button" :disabled="runActive || choosingExecutable" @click="useBundledExecutable">
              Use Bundled
            </button>
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>

<script>
import { mapState } from 'vuex'
import { examples } from '../examples'
import {
  configurationProblems, editorInput, InputProblems, loadConfiguration, resetConfiguration, serializeConfiguration
} from '../simulation-config'

// Shown in the status bar while the problem list explains why Run refused.
const RUN_REFUSED = 'The input has problems; the list above says what to fix.'

export default {
  name: 'control-area',
  emits: ['result-ready', 'run-active'],
  data () {
    return {
      executable: '',
      bundledExecutable: '',
      choosingExecutable: false,
      runStatus: '',
      runError: '',
      runLog: '',
      examples,
      examplesOpen: false,
      resultPath: '',
      // What is wrong with the input, shown above the status bar.
      problems: [],
      problemsTitle: '',
      problemsCheckable: false
    }
  },
  computed: {
    runActive () {
      return ['running', 'cancelling'].includes(this.runStatus)
    },
    ...mapState('SimSettings', ['simulation'])
  },
  async mounted () {
    if (!window.dnpsoupDesktop) return
    this.removeLogListener = window.dnpsoupDesktop.onSimulationLog(this.appendRunLog)
    try {
      const { executable, bundledExecutable } = await window.dnpsoupDesktop.getExecutable()
      this.executable = executable
      this.bundledExecutable = bundledExecutable
    } catch (error) {
      this.runError = error.message
    }
  },
  watch: {
    // The editor locks while a run is active and unlocks once it completes,
    // fails or is cancelled.
    runActive (active) {
      this.$emit('run-active', active)
      if (active) this.examplesOpen = false
    }
  },
  beforeUnmount () {
    if (this.removeLogListener) this.removeLogListener()
  },
  methods: {
    // The input as JSON; throws InputProblems when the simulator would refuse it.
    prepareOutput () {
      return serializeConfiguration(this.$store.state)
    },
    // Opens a file in the editor and returns what is wrong with it.
    prepareInput (content) {
      return loadConfiguration(this.$store, content)
    },
    showProblems (title, problems, checkable = true) {
      this.problemsTitle = title
      this.problems = problems
      this.problemsCheckable = checkable
    },
    clearProblems () {
      this.showProblems('', [], false)
      if (this.runError === RUN_REFUSED) {
        this.runError = ''
        this.runStatus = ''
      }
    },
    checkInput () {
      const problems = configurationProblems(editorInput(this.$store.state))
      if (problems.length) {
        this.showProblems(`${problems.length} ${problems.length === 1 ? 'problem' : 'problems'} to fix before Save or Run`, problems)
      } else {
        this.clearProblems()
      }
    },
    async saveToFileClicked () {
      try {
        const output = this.prepareOutput()
        this.clearProblems()
        await window.dnpsoupDesktop.saveConfiguration(output)
      } catch (error) {
        if (error instanceof InputProblems) {
          this.showProblems(`Not saved: ${error.problems.length} ${error.problems.length === 1 ? 'problem' : 'problems'} to fix first`, error.problems)
        } else {
          this.showProblems('Not saved', [error.message], false)
        }
      }
    },
    async loadFromFileClicked () {
      let content
      try {
        content = await window.dnpsoupDesktop.openConfiguration()
        if (content === null) return
        this.openContent(content)
      } catch (error) {
        this.showProblems('Could not open the file; the editor is unchanged', [error.message], false)
      }
    },
    // Loads an input like Load from File and lists any problems it has.
    openContent (content) {
      const problems = this.prepareInput(content)
      if (problems.length) {
        this.showProblems(`Opened, with ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}`, problems)
      } else {
        this.clearProblems()
      }
    },
    openExample (example) {
      this.examplesOpen = false
      if (this.runActive) return
      try {
        this.openContent(example.content)
      } catch (error) {
        this.showProblems(`Could not open the ${example.title} example; the editor is unchanged`, [error.message], false)
      }
    },
    // Close the menu when focus moves outside it (a click elsewhere, or Tab).
    examplesFocusOut (event) {
      if (!this.$refs.examplesMenu?.contains(event.relatedTarget)) this.examplesOpen = false
    },
    resetClicked () {
      resetConfiguration(this.$store)
      this.clearProblems()
    },
    appendRunLog (text) {
      // Follow new output unless the user scrolled up to read earlier lines.
      const log = this.$refs.simulationLog
      const following = !log || log.scrollHeight - log.scrollTop - log.clientHeight < 24
      this.runLog = (this.runLog + text).slice(-48 * 1024)
      if (following) {
        this.$nextTick(() => {
          const shown = this.$refs.simulationLog
          if (shown) shown.scrollTop = shown.scrollHeight
        })
      }
    },
    async chooseExecutable () {
      this.choosingExecutable = true
      this.runError = ''
      try {
        const executable = await window.dnpsoupDesktop.chooseExecutable()
        if (executable) this.executable = executable
        return executable
      } catch (error) {
        this.runError = error.message
      } finally {
        this.choosingExecutable = false
      }
    },
    async useBundledExecutable () {
      this.choosingExecutable = true
      this.runError = ''
      try {
        this.executable = await window.dnpsoupDesktop.useBundledExecutable()
      } catch (error) {
        this.runError = error.message
      } finally {
        this.choosingExecutable = false
      }
    },
    async runClicked () {
      if (this.runActive || this.choosingExecutable) return
      this.runError = ''
      this.runLog = ''
      this.runStatus = ''
      this.resultPath = ''
      try {
        const task = this.simulation.task.name
        if (!task || task === 'Default') {
          throw new Error('Choose a simulation task under Settings → Task Settings. Select Intensity for a quick check.')
        }
        let input
        try {
          input = this.prepareOutput()
        } catch (error) {
          if (!(error instanceof InputProblems)) throw error
          this.showProblems(`Not run: ${error.problems.length} ${error.problems.length === 1 ? 'problem' : 'problems'} to fix first`, error.problems)
          throw new Error(RUN_REFUSED, { cause: error })
        }
        this.clearProblems()
        if (!this.executable && !await this.chooseExecutable()) return
        this.runStatus = 'running'
        const run = await window.dnpsoupDesktop.runSimulation(input)
        this.runStatus = run.status
        this.resultPath = run.resultPath || ''
        this.runError = run.error || ''
        if (this.resultPath) this.$emit('result-ready', this.resultPath)
      } catch (error) {
        this.runStatus = 'failed'
        this.runError = error.message
      }
    },
    async cancelRun () {
      if (this.runStatus !== 'running') return
      this.runStatus = 'cancelling'
      try {
        await window.dnpsoupDesktop.cancelSimulation()
      } catch (error) {
        if (this.runStatus === 'cancelling') this.runStatus = 'running'
        this.runError = error.message
      }
    },
    async showResult () {
      try {
        await window.dnpsoupDesktop.showResult()
      } catch (error) {
        this.runError = error.message
      }
    }
  }
}
</script>

<style scoped>
#control-area {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  height: 100%;
  overflow: hidden;
}

.app-bar {
  background: #142b4d;
  color: #f1f6ff;
  border-bottom: 1px solid #2b466c;
}

.app-bar-inner,
.run-footer-inner {
  max-width: 1536px;
  margin: 0 auto;
  padding-inline: clamp(12px, 2.15vw, 30px);
}

.app-bar-inner {
  display: flex;
  align-items: center;
  gap: clamp(8px, 2vw, 26px);
  min-height: 64px;
}

.app-brand {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: .65rem;
  color: #fff;
  font-size: 1.25rem;
  font-weight: 730;
  letter-spacing: -.035em;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid #496797;
  border-radius: 10px;
  background: #244472;
  color: #bbd5ff;
  font-size: 1.1rem;
}

.file-actions,
.run-actions {
  display: flex;
  align-items: center;
  gap: .25rem;
}

.run-actions {
  margin-left: auto;
}

.examples-menu {
  position: relative;
}

.examples-list {
  position: absolute;
  z-index: 20;
  top: calc(100% + 6px);
  left: 0;
  width: min(420px, 90vw);
  margin: 0;
  padding: .3rem;
  list-style: none;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: 0 8px 24px rgb(16 32 56 / 18%);
}

.example-item {
  display: flex;
  flex-direction: column;
  gap: .1rem;
  width: 100%;
  padding: .45rem .6rem;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--text);
  text-align: left;
}

.example-item span {
  color: var(--muted);
  font-size: .8rem;
}

.example-item:hover,
.example-item:focus-visible {
  background: var(--accent-soft);
}

.toolbar-button {
  padding: .4rem .6rem;
  color: #e3edff;
  white-space: nowrap;
}

.toolbar-button:hover:not(:disabled) {
  background: #274873;
  color: #fff;
}

.toolbar-button i,
.run-button i {
  margin-right: .25rem;
}

.run-button {
  min-width: 76px;
  padding: .42rem .75rem;
  border-color: transparent;
  background: #abcaff;
  color: #122d5d;
}

.run-button:hover:not(:disabled) {
  background: #c6daff;
  color: #122d5d;
}

.run-footer {
  border-top: 1px solid var(--border);
  background: var(--surface);
}

.run-footer-row,
.run-state,
.runtime {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .35rem .55rem;
}

.run-footer-row {
  justify-content: space-between;
  min-height: 48px;
  padding-block: .35rem;
}

.run-state,
.runtime {
  min-width: 0;
  color: var(--muted);
  font-size: .82rem;
}

.status-dot {
  width: .55rem;
  height: .55rem;
  flex: 0 0 auto;
  border-radius: 50%;
  background: #889bb5;
}

.status-dot.completed { background: var(--accent); }
.status-dot.running, .status-dot.cancelling { background: #ad6e19; }
.status-dot.failed { background: var(--danger); }

.footer-button {
  padding: .15rem .4rem;
  color: var(--accent);
  font-size: .8rem;
}

.footer-button:hover:not(:disabled) {
  background: var(--accent-soft);
  color: var(--accent-hover);
}

.run-log-details {
  margin-top: .25rem;
  color: var(--muted);
  font-size: .82rem;
}

.run-log-details summary {
  width: fit-content;
  padding: .2rem .3rem;
  cursor: pointer;
}

.simulation-log {
  max-height: 23vh;
  margin: .25rem 0 0;
  overflow: auto;
  padding: .65rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface-subtle);
  font: .75rem/1.5 var(--mono);
  white-space: pre-wrap;
}

.simulation-error {
  max-height: 18vh;
  overflow: auto;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.input-problems {
  margin-top: .45rem;
  padding: .5rem .65rem;
  border: 1px solid color-mix(in srgb, var(--danger) 45%, var(--border));
  border-radius: 8px;
  background: color-mix(in srgb, var(--danger) 6%, var(--surface));
  font-size: .82rem;
}

.input-problems-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .5rem;
  color: var(--danger);
}

.input-problems-list {
  max-height: 22vh;
  margin: .25rem 0 0;
  padding-left: 1.2rem;
  overflow: auto;
  overflow-wrap: anywhere;
}

@media (max-width: 840px) {
  .file-label {
    display: none;
  }
}

@media (max-width: 600px) {
  .brand-mark {
    width: 28px;
    height: 28px;
  }

  .app-brand {
    gap: .4rem;
    font-size: 1.1rem;
  }

  .toolbar-button {
    padding-inline: .4rem;
  }
}
</style>
