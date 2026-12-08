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

// What the editor holds, as JSON, whether or not the simulator would accept it.
const output = () => JSON.parse(JSON.stringify(config.editorInput(store.state)))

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

// A complete input the simulator accepts, with the pulse sequence above.
function validInput () {
  return {
    spinsys: {
      euler: { alpha: 0, beta: 0, gamma: 0 },
      spins: {
        0: { type: 'e', x: 0, y: 0, z: 0, t1: 1e-3, t2: 1e-6 },
        1: { type: 'H1', x: 0, y: 0, z: 4, t1: 10, t2: 1e-3 }
      },
      interactions: [
        { name: 'shielding', id: 7, entries: { id: 0, x: 2.0032, y: 2.0032, z: 2.0032, euler: { alpha: 0, beta: 0, gamma: 0 } } },
        { name: 'hyperfine', id: 3, entries: { id1: 0, id2: 1 } }
      ],
      irradiation: ['e', 'H']
    } as Record<string, any>,
    pulseseq: pulseSequence() as Record<string, any>,
    settings: {
      euler: { alpha: 0, beta: 0, gamma: 0 },
      ncores: 1,
      acq: 'H1',
      Magnet: { b0: 9.4 },
      Gyrotron: { em_frequency: 263e9 },
      Probe: { mas_frequency: 0, temperature: 100, mas_increment: 1e-5 },
      task: 'Intensity'
    } as Record<string, any>
  }
}

// Opens `input` in the editor and returns the problems it lists.
const open = (input: unknown) => config.loadConfiguration(store, JSON.stringify(input))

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
  assert.deepEqual(open(validInput()), [])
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
  open(validInput())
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
  open(validInput())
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
  open(validInput())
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
  open(validInput())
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

test('a file round trips with its custom relaxation, gamma angles and interaction ids', async () => {
  await createEditor()
  const input = validInput()
  input.spinsys['custom-relaxation'] = [
    { t: 0.5, operator: [{ scale: 1, terms: [{ id: 0, type: 'z' }, { id: 1, type: 'z' }] }] }
  ]
  input.settings.task = 'PowderIntensity'
  input.settings.euler_scheme = { zcw: 3, sphere: 1, gamma_cnt: 4 }
  input.settings.averaging_scheme = 'simple'
  input.settings.Probe.magic_angle = 0.9553

  assert.deepEqual(open(input), [])
  const saved = output()
  assert.deepEqual(saved.spinsys['custom-relaxation'], input.spinsys['custom-relaxation'])
  assert.deepEqual(saved.settings.euler_scheme, { zcw: 3, sphere: 1, gamma_cnt: 4 })
  assert.deepEqual(saved.spinsys.interactions.map((i: any) => i.id), [7, 3])
  assert.equal(saved.settings.averaging_scheme, 'simple')
  assert.equal(saved.settings.Probe.magic_angle, 0.9553)

  // A new interaction gets a free id, not one a loaded interaction has.
  store.dispatch('spinsys/addTwoSpinInteraction', { name: 'dipole', spinId1: 0, spinId2: 1 })
  const ids = output().spinsys.interactions.map((i: any) => i.id)
  assert.equal(new Set(ids).size, 3)
})

test('other spellings the engine reads are saved in the editor spelling', async () => {
  await createEditor()
  const input = validInput()
  delete input.settings.Magnet
  delete input.settings.Gyrotron
  input.settings.b0 = 3.35
  input.settings.em_frequency = 94e9
  input.settings.task = 'FieldProfile'
  input.settings.euler_scheme = { zcw: 2 }
  input.settings['task details'] = { fields: [3.34, 3.35, 3.36] }
  input.spinsys.spins[1] = { type: 'H1', x: 0, y: 0, z: 4, T1: 10 }

  assert.deepEqual(open(input), [])
  const saved = output()
  assert.equal(saved.settings.Magnet.b0, 3.35)
  assert.equal(saved.settings.Gyrotron.em_frequency, 94e9)
  assert.deepEqual(saved.settings['task details'], { fields: [3.34, 3.35, 3.36] })
  assert.deepEqual(saved.spinsys.spins[1], { type: 'H1', x: 0, y: 0, z: 4, t1: 10 })
})

test('a scan without a spin channel leaves the spin out', async () => {
  await createEditor()
  const input = validInput()
  input.settings.task = 'scan1d'
  input.settings.euler_scheme = { zcw: 2, sphere: 0 }
  input.settings['task details'] = { type: 'EmrLength', name: 'chirp', range: { begin: 1, end: 5, step: 1 } }
  assert.deepEqual(open(input), [])
  assert.deepEqual(output().settings['task details'], input.settings['task details'])

  store.dispatch('SimSettings/setScanType', 'GammaB1')
  store.dispatch('SimSettings/setScanName', 'source')
  const editorInput = config.editorInput(store.state)
  assert.equal('spin' in editorInput.settings['task details'], false)
  assert.deepEqual(config.configurationProblems(editorInput),
    ['settings › task details › spin: a GammaB1 scan needs a spin channel.'])
})

test('Save is blocked and lists the problems the simulator would refuse', async () => {
  const { editor } = await createEditor()
  open(validInput())
  store.dispatch('SimSettings/setNumCores', 0)
  store.dispatch('SimSettings/setAcq', 'C13')
  let saved = false
  ipc.invoke = async channel => { saved ||= channel === 'configuration:save'; return undefined }

  await editor.saveToFileClicked()
  assert.equal(saved, false)
  assert.match(editor.problemsTitle, /Not saved: 1 problem/)
  assert.deepEqual(editor.problems, ['settings › ncores: must be >= 1.'])

  // The rules across the document are checked once the schema passes.
  store.dispatch('SimSettings/setNumCores', 1)
  await editor.saveToFileClicked()
  assert.deepEqual(editor.problems, ['settings › acq: "C13" is not a spin type in the spin system.'])
  store.dispatch('SimSettings/setAcq', 'H1')
  editor.checkInput()
  assert.deepEqual(editor.problems, [])
  await editor.saveToFileClicked()
  assert.equal(saved, true)
})

test('Save asks for a task before anything else', async () => {
  const { editor } = await createEditor()
  open(validInput())
  store.dispatch('SimSettings/setTaskName', 'Default')
  await editor.saveToFileClicked()
  assert.deepEqual(editor.problems, ['settings › task: choose a simulation task in Settings.'])
})

test('Run refuses an input with problems without launching the simulator', async () => {
  const { editor } = await createEditor()
  open(validInput())
  store.dispatch('SimSettings/setMagneticField', -1)
  editor.executable = '/local/dnpsoup_exec'
  let invoked = false
  ipc.invoke = async () => { invoked = true; return undefined }

  await editor.runClicked()
  assert.equal(invoked, false)
  assert.equal(editor.runStatus, 'failed')
  assert.match(editor.problemsTitle, /Not run/)
  assert.deepEqual(editor.problems, ['settings › Magnet › b0: must be > 0.'])

  // Fixing the input clears the list and the refusal in the status bar.
  store.dispatch('SimSettings/setMagneticField', 9.4)
  editor.checkInput()
  assert.deepEqual(editor.problems, [])
  assert.equal(editor.runError, '')
})

test('Load opens a file with problems and lists them', async () => {
  const { editor } = await createEditor()
  const input = validInput()
  input.settings.ncores = 0
  input.settings.unknown_option = true
  delete input.spinsys.spins[0].x
  ipc.invoke = async channel => channel === 'configuration:open' ? JSON.stringify(input) : undefined

  await editor.loadFromFileClicked()
  assert.match(editor.problemsTitle, /Opened, with 4 problems/)
  assert.deepEqual(editor.problems, [
    'spinsys › spins › 0: missing "x".',
    'settings: "unknown_option" is not an allowed key.',
    'settings › ncores: must be >= 1.',
    'settings › unknown_option: the editor does not keep this; Save will leave it out.'
  ])
  assert.equal(store.state.spinsys.spins.length, 2)
  assert.equal(output().settings.Magnet.b0, 9.4)
})

test('Load leaves the editor unchanged when the file is not an input', async () => {
  const { editor } = await createEditor()
  open(validInput())
  const before = config.serializeConfiguration(store.state)
  for (const content of ['{ not json', '[1, 2]']) {
    ipc.invoke = async channel => channel === 'configuration:open' ? content : undefined
    await editor.loadFromFileClicked()
    assert.match(editor.problemsTitle, /Could not open/)
    assert.equal(config.serializeConfiguration(store.state), before)
  }
})

test('editing locks while a run is active and unlocks when it completes, fails or is cancelled', async () => {
  const { wrapper, editor } = await createEditor()
  open(validInput())
  editor.executable = '/local/dnpsoup_exec'
  const button = (label: string) => wrapper.findAll('button').find(b => b.text().startsWith(label))!
  for (const outcome of ['completed', 'cancelled', 'failed', 'rejected']) {
    let finishRun: (result: unknown) => void = () => {}
    let failRun: (error: Error) => void = () => {}
    ipc.invoke = channel => channel === 'simulation:run'
      ? new Promise((resolve, reject) => { finishRun = resolve; failRun = reject })
      : Promise.resolve()

    const pendingRun = editor.runClicked()
    await flushPromises()
    assert.equal(editor.runActive, true, outcome)
    assert.equal(button('Load').attributes('disabled'), '', outcome)
    assert.equal(button('Reset').attributes('disabled'), '', outcome)
    assert.equal(button('Cancel').attributes('disabled'), undefined, outcome)
    if (outcome === 'rejected') failRun(new Error('simulator crashed'))
    else finishRun({ status: outcome, error: outcome === 'failed' ? 'exit code 1' : undefined })
    await pendingRun
    await flushPromises()
    assert.equal(editor.runActive, false, outcome)
    assert.equal(button('Load').attributes('disabled'), undefined, outcome)
    assert.equal(button('Reset').attributes('disabled'), undefined, outcome)
  }
  assert.deepEqual(wrapper.emitted('run-active'), [[true], [false], [true], [false], [true], [false], [true], [false]])
})

test('the simulation log is open as soon as output arrives', async () => {
  const { wrapper, editor } = await createEditor()
  editor.appendRunLog('[Intensity] 1 crystallite calculation(s).\n')
  await flushPromises()
  const log = wrapper.find('details.run-log-details')
  assert.equal(log.attributes('open'), '')
  assert.match(log.find('pre').text(), /crystallite/)
})
