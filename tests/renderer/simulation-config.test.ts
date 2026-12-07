// @vitest-environment jsdom
import assert from 'node:assert/strict'
import { beforeEach, test, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import type { DesktopApi } from '../../src/shared/desktop-api'

// The preload script runs against this stand-in for Electron's IPC.
const ipc = vi.hoisted(() => ({
  invoke: async (..._args: unknown[]): Promise<unknown> => undefined,
  on: (..._args: unknown[]) => {},
  removeListener: (..._args: unknown[]) => {}
}))
vi.mock('electron', () => ({
  contextBridge: {
    exposeInMainWorld: (key: string, api: DesktopApi) => {
      (window as unknown as Record<string, unknown>)[key] = api
    }
  },
  ipcRenderer: {
    invoke: (...args: unknown[]) => ipc.invoke(...args),
    on: (...args: unknown[]) => ipc.on(...args),
    removeListener: (...args: unknown[]) => ipc.removeListener(...args)
  }
}))

const { default: store } = await import('../../src/renderer/store')
const { default: ControlArea } = await import('../../src/renderer/components/ControlArea.vue')
const config = await import('../../src/renderer/simulation-config')
await import('../../src/preload/index')

type Editor = InstanceType<typeof ControlArea> & Record<string, any>

const noExecutable = async (channel: unknown) =>
  channel === 'simulation:get-executable' ? { executable: '', bundledExecutable: '' } : undefined

beforeEach(() => {
  ipc.invoke = noExecutable
  ipc.on = () => {}
})

// Mounts the toolbar and waits until it has asked which simulator to use.
async function createEditor () {
  const wrapper = mount(ControlArea, { global: { plugins: [store] } })
  await flushPromises()
  const editor = wrapper.vm as Editor
  editor.resetClicked()
  return { wrapper, editor }
}

const output = () => JSON.parse(config.serializeConfiguration(store.state))

function pulseSequence () {
  return {
    name: 'Sweep',
    increment: 1e-9,
    components: {
      source: { e: { frequency: 1e6, phase: 90 }, H: { frequency: 2e6, phase: 0, offset: -10 as number | null } }
    } as Record<string, Record<string, Record<string, unknown>>>,
    sections: {
      chirp: { type: 'Chirp', size: 10, names: ['source'], span: -30e6, 'spin type': 'e', params: {} },
      loop: { type: 'Section', size: 2, names: ['chirp'], phase0: { reset: true, seed: 17 }, params: {} }
    } as Record<string, Record<string, unknown>>,
    sequence: ['loop']
  }
}

test('pulse JSON round trips with chirp, phase reset, and EMR offsets', async () => {
  await createEditor()
  const input = pulseSequence()

  config.loadPulseseq(store, input)
  const pulseseq = output().pulseseq
  assert.deepEqual(pulseseq.sections, input.sections)
  assert.deepEqual(pulseseq.sequence, input.sequence)
  assert.equal(pulseseq.components.source.e.offset, 0)
  assert.equal(pulseseq.components.source.H.offset, -10)

  input.components.source!.e!.offset = null
  config.loadPulseseq(store, input)
  assert.equal(output().pulseseq.components.source.e.offset, 0)
})

test('2D scan import and export preserve each spin and range', async () => {
  await createEditor()
  const settings = config.settingsOutput(store.state)
  settings.task = 'scan2d'
  settings['task details'] = {
    type1: 'GammaB1',
    spin1: 'e',
    name1: 'source',
    range1: { begin: 1e6, end: 3e6, step: 1e6 },
    type2: 'EmrPhase',
    spin2: 'H',
    name2: 'source',
    range2: { begin: 0, end: 90, step: 45 }
  }

  config.loadSettings(store, settings)
  const saved = output().settings
  assert.equal(saved.task, 'scan2d')
  assert.deepEqual(saved['task details'], settings['task details'])
})

test('invalid pulse references fail load and save with the offending name', async () => {
  await createEditor()
  config.loadPulseseq(store, pulseSequence())
  const valid = config.serializeConfiguration(store.state)
  const badSequence = JSON.parse(valid)
  badSequence.pulseseq.sections.loop.names = ['missing']
  assert.throws(() => config.loadConfiguration(store, JSON.stringify(badSequence)), /loop.*missing/)
  assert.equal(config.serializeConfiguration(store.state), valid)

  store.dispatch('pulseseq/addSectionToSequence', 'missing')
  assert.throws(() => config.serializeConfiguration(store.state), /unknown section \[missing\]/)
  store.dispatch('pulseseq/deleteNameInSequence', 'missing')

  const cyclic = JSON.parse(valid)
  cyclic.pulseseq.sections.loop.names = ['loop']
  assert.throws(() => config.loadConfiguration(store, JSON.stringify(cyclic)), /Cycle.*\[loop\]/)
  assert.equal(config.serializeConfiguration(store.state), valid)

  const missingEmr = JSON.parse(valid)
  delete missingEmr.pulseseq.components.source
  assert.throws(() => config.loadConfiguration(store, JSON.stringify(missingEmr)), /chirp.*source/)
  assert.equal(config.serializeConfiguration(store.state), valid)
})

test('renames retain pulse references and deletion protects dependent sections', async () => {
  await createEditor()
  config.loadPulseseq(store, pulseSequence())
  const getSection = store.getters['pulseseq/getSectionByName']

  assert.throws(() => store.dispatch('pulseseq/deleteEmrByName', 'source'), /used by section \[chirp\]/)
  assert.throws(() => store.dispatch('pulseseq/deleteSectionByName', 'chirp'), /used by section \[loop\]/)

  store.dispatch('pulseseq/updateSection', { ...getSection('loop'), name: 'repeat', previousName: 'loop' })
  store.dispatch('pulseseq/updateSection', { ...getSection('chirp'), name: 'sweep', previousName: 'chirp' })
  store.dispatch('pulseseq/updateEmr', { ...store.state.pulseseq.emrs[0], edit: 'edit', index: 0, name: 'transmitter' })
  const pulseseq = output().pulseseq
  assert.deepEqual(pulseseq.sequence, ['repeat'])
  assert.deepEqual(pulseseq.sections.repeat.names, ['sweep'])
  assert.deepEqual(pulseseq.sections.sweep.names, ['transmitter'])

  store.dispatch('pulseseq/deleteSectionByName', 'repeat')
  assert.deepEqual(output().pulseseq.sequence, [])
})

test('Run uses the Save snapshot and displays the reported result', async () => {
  const { wrapper, editor } = await createEditor()
  store.dispatch('SimSettings/setTaskName', 'Intensity')
  config.loadPulseseq(store, pulseSequence())
  const input = editor.prepareOutput()
  const calls: unknown[][] = []
  ipc.invoke = async (...args) => {
    calls.push(args)
    if (args[0] === 'simulation:choose-executable') return '/local/dnpsoup_exec'
    editor.appendRunLog('Intensity complete\n')
    return { status: 'completed', resultPath: '/run/simulation.result' }
  }

  await editor.runClicked()
  assert.deepEqual(calls, [['simulation:choose-executable'], ['simulation:run', input]])
  assert.equal(editor.runStatus, 'completed')
  assert.equal(editor.runLog, 'Intensity complete\n')
  assert.equal(editor.resultPath, '/run/simulation.result')
  assert.deepEqual(wrapper.emitted('result-ready'), [['/run/simulation.result']])
})

test('Run asks the user to choose a task without launching the simulator', async () => {
  const { editor } = await createEditor()
  editor.executable = '/local/dnpsoup_exec'
  let invoked = false
  ipc.invoke = async () => { invoked = true; return undefined }

  await editor.runClicked()
  assert.equal(editor.runStatus, 'failed')
  assert.match(editor.runError, /Choose a simulation task.*Intensity/)
  assert.equal(invoked, false)
  assert.equal(output().settings.task, 'Default')
})

test('Save and Load pass the configuration through the main process', async () => {
  const { editor } = await createEditor()
  config.loadPulseseq(store, pulseSequence())
  const saved = editor.prepareOutput()
  const calls: unknown[][] = []
  ipc.invoke = async (...args) => {
    calls.push(args)
    return args[0] === 'configuration:open' ? saved : undefined
  }

  await editor.saveToFileClicked()
  editor.resetClicked()
  await editor.loadFromFileClicked()
  assert.deepEqual(calls, [['configuration:save', saved], ['configuration:open']])
  assert.deepEqual(output().pulseseq, JSON.parse(saved).pulseseq)
})

test('Run uses the bundled executable after clearing a custom selection', async () => {
  const bundledExecutable = '/app/Resources/dnpsoup/dnpsoup_exec'
  const calls: unknown[] = []
  ipc.invoke = async channel => {
    calls.push(channel)
    if (channel === 'simulation:get-executable') {
      return { executable: '/custom/dnpsoup_exec', bundledExecutable }
    }
    if (channel === 'simulation:use-bundled-executable') return bundledExecutable
    return { status: 'completed', resultPath: '/run/simulation.result' }
  }
  const { editor } = await createEditor()
  store.dispatch('SimSettings/setTaskName', 'Intensity')
  assert.equal(editor.executable, '/custom/dnpsoup_exec')
  assert.equal(editor.bundledExecutable, bundledExecutable)

  await editor.useBundledExecutable()
  await editor.runClicked()
  assert.equal(editor.executable, bundledExecutable)
  assert.equal(editor.runStatus, 'completed')
  assert.deepEqual(calls, [
    'simulation:get-executable', 'simulation:use-bundled-executable', 'simulation:run'
  ])
})

test('Cancel leaves the run active until the simulator stops', async () => {
  const { editor } = await createEditor()
  store.dispatch('SimSettings/setTaskName', 'Intensity')
  editor.executable = '/local/dnpsoup_exec'
  let finishRun: (result: unknown) => void = () => {}
  const calls: unknown[] = []
  ipc.invoke = channel => {
    calls.push(channel)
    if (channel === 'simulation:run') {
      return new Promise(resolve => { finishRun = resolve })
    }
    return Promise.resolve()
  }

  const pendingRun = editor.runClicked()
  await editor.cancelRun()
  assert.equal(editor.runStatus, 'cancelling')
  assert.equal(editor.runActive, true)
  finishRun({ status: 'cancelled' })
  await pendingRun
  assert.deepEqual(calls, ['simulation:run', 'simulation:cancel'])
  assert.equal(editor.runStatus, 'cancelled')
  assert.equal(editor.runActive, false)
})
