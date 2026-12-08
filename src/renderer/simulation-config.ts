// Converts between the editor's Vuex state and a DNPSOUP input file
// ({"spinsys": ..., "pulseseq": ..., "settings": ...}).

import type { Store } from 'vuex'
import { inputProblems, type DnpsoupInput } from '../shared/input-schema'
import { ruleProblems } from '../shared/input-rules'

type Json = Record<string, any>

interface Euler { alpha: number | string, beta: number | string, gamma: number | string }

interface EditorSpin {
  id: number
  spinType: string
  x: number | string
  y: number | string
  z: number | string
  t1: number | string | null
  t2: number | string | null
}

interface OneSpinInteraction {
  name: string
  id: number
  entries: {
    id: number
    x: number | string
    y: number | string
    z: number | string
    euler: Euler
  }
}

interface TwoSpinInteraction {
  name: string
  id: number
  entries: { id1: number, id2: number, value?: number }
}

type EditorInteraction = OneSpinInteraction | TwoSpinInteraction | Json

interface EditorChannel {
  spinType: string
  frequency: number | string
  phase: number | string
  offset?: number | string | null
}

interface EditorEmr { name: string, channels: EditorChannel[] }

interface EditorSection {
  name: string
  type: string
  size: number
  names: string[]
  params?: Json
  span?: number | string
  spinType?: string
  phase0?: { reset: boolean, seed: number }
}

interface Range { begin: number, end: number, step: number }

export interface EditorState {
  spinsys: {
    euler: Euler
    spins: EditorSpin[]
    interactions: EditorInteraction[]
    spinGroups: number[][]
    customRelaxation: Json[]
  }
  pulseseq: {
    name: string
    increment: number | string
    emrs: EditorEmr[]
    sections: EditorSection[]
    sequence: string[]
  }
  SimSettings: {
    passthrough: { averaging_scheme?: string, magic_angle?: number }
    sample: {
      euler: Euler
      eulerOption: string
      eulerScheme: { zcw: number | string, sphere: number | string, gammaCnt: number | null }
      eulers: Euler[]
    }
    simulation: {
      ncores: number | string
      task: {
        name: string
        taskDetails: {
          samplingStepSize: number
          emrRange: Range
          fieldRange: Range
          fields: number[]
          emrs: number[]
          type: string
          spin: string
          name: string
          range: Range
          type1: string
          spin1: string
          name1: string
          range1: Range
          type2: string
          spin2: string
          name2: string
          range2: Range
        }
      }
    }
    hardware: {
      magnet: { b0: number | string }
      gyrotron: { emFrequency: number | string }
      probe: {
        acq: string
        masFrequency: number | string
        temperature: number | string
        masIncrement: number | string
      }
    }
  }
}

export type EditorStore = Store<EditorState>

// The editor keeps form values as typed; JSON gets numbers.
const num = (value: unknown): number => parseFloat(value as string)
const int = (value: unknown): number => parseInt(value as string)
const has = (object: object, key: string): boolean => Object.prototype.hasOwnProperty.call(object, key)
const isObject = (value: unknown): value is Json => !!value && typeof value === 'object' && !Array.isArray(value)
// Sets an optional number only when the editor has one.
const setNumber = (target: Json, key: string, value: unknown) => {
  if (value === null || value === undefined || value === '') return
  const number = num(value)
  if (Number.isFinite(number)) target[key] = number
}
const toRadians = (degrees: unknown) => num(degrees) / 180.0 * Math.PI
const toDegrees = (radians: unknown) => num(radians) / Math.PI * 180.0
const eulerToRadians = (euler: Euler) => ({
  alpha: toRadians(euler.alpha),
  beta: toRadians(euler.beta),
  gamma: toRadians(euler.gamma)
})
// Angles left out of a file are zero.
const eulerToDegrees = (euler: Json = {}) => ({
  alpha: toDegrees(euler.alpha ?? 0),
  beta: toDegrees(euler.beta ?? 0),
  gamma: toDegrees(euler.gamma ?? 0)
})

// ------------------------------------------------------------------- output

export function spinsysOutput (state: EditorState): Json {
  const { euler, spins, interactions, spinGroups } = state.spinsys
  const result: Json = {
    euler: eulerToRadians(euler),
    interactions: [],
    spins: {},
    irradiation: []
  }
  for (const spin of spins) {
    const output: Json = {
      type: spin.spinType,
      x: num(spin.x),
      y: num(spin.y),
      z: num(spin.z)
    }
    setNumber(output, 't1', spin.t1)
    setNumber(output, 't2', spin.t2)
    result.spins[spin.id] = output
  }
  for (const interaction of interactions) {
    if (!has(interaction, 'entries')) {
      // unknown interaction
      result.interactions.push({ ...interaction })
    } else if (has(interaction.entries, 'id1')) {
      // two spin interaction
      result.interactions.push({ ...interaction })
    } else {
      // one spin interaction
      const { entries } = interaction as OneSpinInteraction
      result.interactions.push({
        name: interaction.name,
        id: int(interaction.id),
        entries: {
          x: num(entries.x),
          y: num(entries.y),
          z: num(entries.z),
          id: int(entries.id),
          euler: eulerToRadians(entries.euler)
        }
      })
    }
  }
  for (const emr of state.pulseseq.emrs) {
    for (const channel of emr.channels) {
      if (!result.irradiation.includes(channel.spinType)) {
        result.irradiation.push(channel.spinType)
      }
    }
  }
  if (spinGroups.length > 0) {
    result['spin-groups'] = spinGroups.map(group => [...group])
  }
  const { customRelaxation = [] } = state.spinsys
  if (customRelaxation.length > 0) {
    result['custom-relaxation'] = JSON.parse(JSON.stringify(customRelaxation))
  }
  return result
}

export function pulseseqOutput (state: EditorState): Json {
  const { name, increment, emrs, sections, sequence } = state.pulseseq
  const result: Json = {
    name,
    increment: num(increment),
    components: {},
    sections: {},
    sequence: [...sequence]
  }
  for (const emr of emrs) {
    const emrContent: Json = {}
    for (const channel of emr.channels) {
      emrContent[channel.spinType] = {
        frequency: num(channel.frequency),
        phase: num(channel.phase),
        offset: channel.offset == null ? 0 : num(channel.offset)
      }
    }
    result.components[emr.name] = emrContent
  }
  for (const section of sections) {
    const sectionContent: Json = {
      type: section.type,
      size: section.size,
      names: [...(section.names || [])],
      params: { ...section.params }
    }
    if (section.type === 'Chirp' && has(section, 'span')) {
      sectionContent.span = num(section.span)
      sectionContent['spin type'] = section.spinType
    }
    if (has(section, 'phase0')) {
      sectionContent.phase0 = { ...section.phase0 }
    }
    result.sections[section.name] = sectionContent
  }
  return result
}

// One scan axis; an EmrLength scan, or one whose spin is not chosen yet, has no spin.
function scanAxis (type: string, name: string, spin: string, range: Range, n: string): Json {
  const axis: Json = { [`type${n}`]: type, [`name${n}`]: name }
  if (spin) axis[`spin${n}`] = spin
  axis[`range${n}`] = { ...range }
  return axis
}

export function settingsOutput (state: EditorState): Json {
  const { sample, simulation, hardware, passthrough = {} } = state.SimSettings
  const details = simulation.task.taskDetails
  const probe: Json = {}
  setNumber(probe, 'mas_frequency', hardware.probe.masFrequency)
  setNumber(probe, 'temperature', hardware.probe.temperature)
  setNumber(probe, 'mas_increment', hardware.probe.masIncrement)
  setNumber(probe, 'magic_angle', passthrough.magic_angle)
  const result: Json = {
    euler: eulerToRadians(sample.euler),
    ncores: int(simulation.ncores),
    acq: hardware.probe.acq,
    Magnet: {
      b0: num(hardware.magnet.b0)
    },
    Gyrotron: {
      em_frequency: num(hardware.gyrotron.emFrequency)
    },
    Probe: probe,
    task: simulation.task.name
  }
  if (passthrough.averaging_scheme !== undefined) {
    result.averaging_scheme = passthrough.averaging_scheme
  }
  if (result.task === 'Scan1d') result.task = 'scan1d'
  if (result.task === 'Scan2d') result.task = 'scan2d'
  if (sample.eulerOption === 'zcw') {
    result.euler_scheme = {
      zcw: int(sample.eulerScheme.zcw),
      sphere: int(sample.eulerScheme.sphere)
    }
    setNumber(result.euler_scheme, 'gamma_cnt', sample.eulerScheme.gammaCnt)
  } else if (sample.eulerOption === 'eulers') {
    result.eulers = sample.eulers.map(eulerToRadians)
  }
  switch (result.task) {
    case 'BuildUp':
    case 'PowderBuildUp':
    case 'PowderBuildUpEnhancement':
      result['task details'] = { sampling_step_size: details.samplingStepSize }
      break
    case 'FieldProfile':
      // Schema v2: the sweep goes in `task details`.
      if (details.fields?.length) {
        result['task details'] = { fields: [...details.fields] }
      } else if (details.emrs?.length) {
        result['task details'] = { emrs: [...details.emrs] }
      } else if (details.fieldRange.begin === 0 && details.fieldRange.end === 0 && details.fieldRange.step === 0) {
        result['task details'] = { 'emr range': { ...details.emrRange } }
      } else {
        result['task details'] = { 'field range': { ...details.fieldRange } }
      }
      break
    case 'scan1d':
      result['task details'] = scanAxis(details.type, details.name, details.spin, details.range, '')
      break
    case 'scan2d':
      result['task details'] = {
        ...scanAxis(details.type1, details.name1, details.spin1, details.range1, '1'),
        ...scanAxis(details.type2, details.name2, details.spin2, details.range2, '2')
      }
      break
    default:
      break
  }
  return result
}

// The input as the editor holds it, checked or not.
export function editorInput (state: EditorState): Json {
  return {
    spinsys: spinsysOutput(state),
    pulseseq: pulseseqOutput(state),
    settings: settingsOutput(state)
  }
}

// An input the simulator would refuse, with one line per problem.
export class InputProblems extends Error {
  problems: string[]
  constructor (problems: string[]) {
    super(problems.join('\n'))
    this.name = 'InputProblems'
    this.problems = problems
  }
}

// Everything wrong with an input: the schema first, then the rules that need
// a schema-valid input (references across the document, ranges).
export function configurationProblems (input: unknown): string[] {
  const settings = isObject(input) && isObject(input.settings) ? input.settings : {}
  if (settings.task === 'Default' || settings.task === '') {
    const rest = inputProblems({ ...(input as Json), settings: { ...settings, task: 'Intensity' } })
      .filter(line => !line.startsWith('settings'))
    return ['settings › task: choose a simulation task in Settings.', ...rest]
  }
  const problems = inputProblems(input)
  if (problems.length > 0) return problems
  try {
    validatePulseReferences((input as Json).pulseseq)
  } catch (error) {
    return [`pulseseq: ${(error as Error).message}`]
  }
  return ruleProblems(input as Json)
}

// The whole input as the editor would save or run it. Throws InputProblems
// when the simulator would refuse it.
export function configurationOutput (state: EditorState): DnpsoupInput {
  const input = editorInput(state)
  const problems = configurationProblems(input)
  if (problems.length > 0) throw new InputProblems(problems)
  return input as DnpsoupInput
}

export function serializeConfiguration (state: EditorState): string {
  return JSON.stringify(configurationOutput(state), null, 2)
}

// ----------------------------------------------------------------- checking

// Every section, sequence entry and pulse must name something that exists,
// and sections must not contain themselves.
export function validatePulseReferences (pulseseq: unknown): void {
  if (!pulseseq || typeof pulseseq !== 'object' || Array.isArray(pulseseq)) {
    throw new Error('The input needs a pulse sequence.')
  }
  const { components, sections = {}, sequence = [] } = pulseseq as Json
  const visiting = new Set<string>()
  const visited = new Set<string>()
  const visit = (name: string) => {
    if (visited.has(name)) return
    if (visiting.has(name)) {
      throw new Error(`Cycle in pulse sequence at section [${name}].`)
    }
    visiting.add(name)
    const section = isObject(sections[name]) ? sections[name] : {}
    const names: string[] = Array.isArray(section.names) ? section.names : []
    const type = String(section.type ?? '').toLowerCase()
    if (type === 'section') {
      if (names.length === 0 && section.size > 0) {
        throw new Error(`Section [${name}] has no members.`)
      }
      for (const member of names) {
        if (!has(sections, member)) {
          throw new Error(`Section [${name}] references unknown section [${member}].`)
        }
        visit(member)
      }
    } else if (['pulse', 'chirp', 'chirppulse', 'chirp-pulse'].includes(type)) {
      if (names.length === 0) {
        throw new Error(`Section [${name}] is missing its EMR component.`)
      }
      if (!has(components || {}, names[0]!)) {
        throw new Error(`Section [${name}] references unknown EMR component [${names[0]}].`)
      }
    }
    visiting.delete(name)
    visited.add(name)
  }
  for (const name of Array.isArray(sequence) ? sequence : []) {
    if (!has(sections, name)) {
      throw new Error(`Sequence references unknown section [${name}].`)
    }
  }
  if (isObject(sections)) Object.keys(sections).forEach(visit)
}

// -------------------------------------------------------------------- input

export function loadSpinsys (store: EditorStore, spinsys: Json): void {
  const dispatch = (action: string, payload?: unknown) => store.dispatch(`spinsys/${action}`, payload)
  dispatch('resetSpinsys')
  dispatch('incrementSpinId')
  dispatch('setSpinsysEuler', eulerToDegrees(spinsys.euler))
  for (const spinId in spinsys.spins || {}) {
    const spin = spinsys.spins[spinId]
    dispatch('addSpin', {
      id: int(spinId),
      x: num(spin.x),
      y: num(spin.y),
      z: num(spin.z),
      spinType: spin.type,
      // Relaxation times are optional and may be spelled T1/T2.
      t1: spin.t1 ?? spin.T1 ?? null,
      t2: spin.t2 ?? spin.T2 ?? null
    })
    dispatch('incrementSpinId')
  }
  for (const interaction of spinsys.interactions || []) {
    const name = String(interaction.name).toLowerCase()
    const entries = interaction.entries || {}
    // The file's id labels the interaction; keep it.
    const id = Number.isInteger(interaction.id) ? interaction.id : undefined
    if (['shielding', 'csa'].includes(name)) {
      dispatch('addOneSpinInteraction', {
        id,
        name,
        tensor: {
          x: num(entries.x),
          y: num(entries.y),
          z: num(entries.z)
        },
        spinId: int(entries.id),
        euler: eulerToDegrees(entries.euler)
      })
    } else {
      const twoSpin: Json = {
        id,
        name,
        spinId1: int(entries.id1),
        spinId2: int(entries.id2)
      }
      if (has(entries, 'value')) {
        twoSpin.value = num(entries.value)
      }
      dispatch('addTwoSpinInteraction', twoSpin)
    }
  }
  dispatch('resetSpinGroups')
  for (const spinIds of spinsys['spin-groups'] || []) {
    dispatch('addSpinGroup', spinIds)
  }
  dispatch('setCustomRelaxation', spinsys['custom-relaxation'] || [])
}

export function loadPulseseq (store: EditorStore, pulseseq: Json): void {
  const dispatch = (action: string, payload?: unknown) => store.dispatch(`pulseseq/${action}`, payload)
  dispatch('resetPulseseq')
  dispatch('setName', has(pulseseq, 'name') ? pulseseq.name : 'Default')
  if (has(pulseseq, 'increment')) {
    dispatch('setIncrement', num(pulseseq.increment))
  }
  for (const compName in pulseseq.components || {}) {
    const channels: EditorChannel[] = []
    for (const channelName in pulseseq.components[compName]) {
      const channel = pulseseq.components[compName][channelName]
      channels.push({
        frequency: num(channel.frequency),
        offset: channel.offset == null ? 0 : num(channel.offset),
        phase: num(channel.phase),
        spinType: channelName
      })
    }
    dispatch('addEmr', { name: compName, channels })
  }
  for (const secName in pulseseq.sections || {}) {
    const section: Json = { ...pulseseq.sections[secName] }
    section.name = secName
    section.names = [...(section.names || [])]
    const type = String(section.type ?? '').toLowerCase()
    if (['chirp', 'chirppulse', 'chirp-pulse'].includes(type)) {
      section.type = 'Chirp'
      section.span = num(section.span)
      section.spinType = section['spin type']
    } else if (type === 'section') {
      section.type = 'Section'
      section.phase0 = { reset: false, seed: 0, ...section.phase0 }
    } else if (type === 'pulse' || type === 'delay') {
      section.type = type === 'pulse' ? 'Pulse' : 'Delay'
    }
    dispatch('addSection', { ...section })
  }
  for (const subseq of pulseseq.sequence || []) {
    dispatch('addSectionToSequence', subseq)
  }
}

export function loadSettings (store: EditorStore, settings: Json): void {
  const dispatch = (action: string, payload?: unknown) => store.dispatch(`SimSettings/${action}`, payload)
  dispatch('resetSimSettings')
  dispatch('setSampleEuler', eulerToDegrees(settings.euler))
  if (has(settings, 'euler_scheme')) {
    dispatch('setEulerPowderOption', 'zcw')
    dispatch('setEulerZCWValue', int(settings.euler_scheme.zcw))
    if (has(settings.euler_scheme, 'sphere')) {
      dispatch('setEulerZCWPowderSphere', int(settings.euler_scheme.sphere))
    }
    if (has(settings.euler_scheme, 'gamma_cnt')) {
      dispatch('setEulerGammaCount', int(settings.euler_scheme.gamma_cnt))
    }
  } else if (has(settings, 'eulers')) {
    dispatch('setEulerPowderOption', 'eulers')
    for (const euler of settings.eulers) {
      dispatch('addEuler', eulerToDegrees(euler))
    }
  }
  if (has(settings, 'ncores')) dispatch('setNumCores', int(settings.ncores))
  if (has(settings, 'acq')) dispatch('setAcq', settings.acq)
  if (has(settings, 'task')) dispatch('setTaskName', settings.task)
  // The hardware may be a block or a top-level key.
  const b0 = settings.Magnet?.b0 ?? settings.b0
  if (b0 !== undefined) dispatch('setMagneticField', num(b0))
  const emFrequency = settings.Gyrotron?.em_frequency ?? settings.em_frequency
  if (emFrequency !== undefined) dispatch('setGyrotronFrequency', num(emFrequency))
  const probe = settings.Probe || {}
  dispatch('setSimIncrement', probe.mas_increment ?? '')
  if (has(probe, 'temperature')) dispatch('setTemperature', num(probe.temperature))
  if (has(probe, 'mas_frequency')) dispatch('setMas', num(probe.mas_frequency))
  const passthrough: Json = {}
  if (has(settings, 'averaging_scheme')) passthrough.averaging_scheme = settings.averaging_scheme
  if (has(probe, 'magic_angle')) passthrough.magic_angle = probe.magic_angle
  dispatch('setPassthrough', passthrough)
  const details = settings['task details'] || {}
  const loadRange = (prefix: string, range: Json) => {
    dispatch(`set${prefix}Begin`, num(range.begin))
    dispatch(`set${prefix}End`, num(range.end))
    dispatch(`set${prefix}Step`, num(range.step))
  }
  switch (settings.task) {
    case 'FieldProfile': {
      // The sweep may be in `task details` (schema v2) or at the top level.
      const sweep = { ...settings, ...details }
      if (has(sweep, 'field range')) {
        loadRange('FieldRange', sweep['field range'])
      } else if (has(sweep, 'emr range')) {
        loadRange('EmrRange', sweep['emr range'])
      } else if (has(sweep, 'fields') || has(sweep, 'emrs')) {
        dispatch('setSweepLists', { fields: sweep.fields, emrs: sweep.emrs })
      }
      break
    }
    case 'scan1d': case 'Scan1d':
      dispatch('setScanType', details.type)
      dispatch('setScanName', details.name)
      loadRange('ScanRange', details.range || {})
      if (has(details, 'spin')) dispatch('setScanSpin', details.spin)
      break
    case 'scan2d': case 'Scan2d':
      dispatch('setScanType1', details.type1)
      dispatch('setScanName1', details.name1)
      loadRange('ScanRange1', details.range1 || {})
      if (has(details, 'spin1')) dispatch('setScanSpin1', details.spin1)
      dispatch('setScanType2', details.type2)
      dispatch('setScanName2', details.name2)
      loadRange('ScanRange2', details.range2 || {})
      if (has(details, 'spin2')) dispatch('setScanSpin2', details.spin2)
      break
    case 'BuildUp': case 'PowderBuildUp': case 'PowderBuildUpEnhancement':
      if (has(details, 'sampling_step_size')) {
        dispatch('setSamplingStepSize', int(details.sampling_step_size))
      }
      break
    default:
      break
  }
}

// The same input with each value where the editor writes it: hardware in its
// block, a field-profile sweep in `task details` (schema v2), T1/T2 as t1/t2.
function editorSpelling (input: Json): Json {
  const copy = JSON.parse(JSON.stringify(input))
  const settings = isObject(copy.settings) ? copy.settings : {}
  if (has(settings, 'b0')) {
    settings.Magnet = { b0: settings.b0 }
    delete settings.b0
  }
  if (has(settings, 'em_frequency')) {
    settings.Gyrotron = { em_frequency: settings.em_frequency }
    delete settings.em_frequency
  }
  if (settings.task === 'FieldProfile') {
    const sweeps = ['fields', 'field range', 'emrs', 'emr range'].filter(key => has(settings, key))
    if (sweeps.length) {
      const details = isObject(settings['task details']) ? settings['task details'] : {}
      for (const key of sweeps) {
        details[key] = settings[key]
        delete settings[key]
      }
      settings['task details'] = details
    }
  }
  for (const spin of Object.values<Json>(isObject(copy.spinsys?.spins) ? copy.spinsys.spins : {})) {
    for (const [upper, lower] of [['T1', 't1'], ['T2', 't2']]) {
      if (isObject(spin) && has(spin, upper!)) {
        spin[lower!] = spin[upper!]
        delete spin[upper!]
      }
    }
  }
  return copy
}

// Keys of `file` that `saved` lacks, as paths.
function missingKeys (file: unknown, saved: unknown, path: string[] = []): string[] {
  if (Array.isArray(file)) {
    if (!Array.isArray(saved) || saved.length !== file.length) return []
    return file.flatMap((item, i) => missingKeys(item, saved[i], [...path, String(i)]))
  }
  if (!isObject(file) || !isObject(saved)) return []
  return Object.keys(file).flatMap(key => has(saved, key)
    ? missingKeys(file[key], saved[key], [...path, key])
    : [[...path, key].join(' › ')])
}

// Replaces the editor's contents with an input file and returns what is wrong
// with it, one line per problem; the file is opened even so. Throws, changing
// nothing, when the file is not a DNPSOUP input or its pulse sequence names
// sections or components that do not exist (the editor cannot show those).
export function loadConfiguration (store: EditorStore, content: string): string[] {
  let input: unknown
  try {
    input = JSON.parse(content)
  } catch (error) {
    throw new Error(`The file is not JSON: ${(error as Error).message}`, { cause: error })
  }
  if (!isObject(input)) {
    throw new Error('The file is not a DNPSOUP input: expected an object with spinsys, pulseseq and settings.')
  }
  if (isObject(input.pulseseq)) validatePulseReferences(input.pulseseq)
  const problems = configurationProblems(input)
  const parts: [string, (store: EditorStore, part: Json) => void, string, string][] = [
    ['spinsys', loadSpinsys, 'spinsys/resetSpinsys', 'spin system'],
    ['pulseseq', loadPulseseq, 'pulseseq/resetPulseseq', 'pulse sequence'],
    ['settings', loadSettings, 'SimSettings/resetSimSettings', 'settings']
  ]
  for (const [key, load, reset, label] of parts) {
    try {
      if (isObject(input[key])) {
        load(store, input[key])
      } else {
        store.dispatch(reset)
      }
    } catch (error) {
      store.dispatch(reset)
      problems.push(`${key}: could not read the ${label} (${(error as Error).message}).`)
    }
  }
  setLoaded(store, true)
  const dropped = missingKeys(editorSpelling(input), editorInput(store.state))
  return [
    ...problems,
    ...dropped.map(path => `${path}: the editor does not keep this; Save will leave it out.`)
  ]
}

// Whether the editor holds a file that was loaded (as opposed to built by hand).
export function setLoaded (store: EditorStore, loaded: boolean): void {
  store.dispatch('spinsys/setLoadedFromFile', loaded)
  store.dispatch('pulseseq/setLoaded', loaded)
  store.dispatch('SimSettings/setSimLoaded', loaded)
}

// Empties the editor.
export function resetConfiguration (store: EditorStore): void {
  setLoaded(store, false)
  store.dispatch('spinsys/resetSpinsys')
  store.dispatch('pulseseq/resetPulseseq')
  store.dispatch('SimSettings/resetSimSettings')
}
