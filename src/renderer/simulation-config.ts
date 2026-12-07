// Converts between the editor's Vuex state and a DNPSOUP input file
// ({"spinsys": ..., "pulseseq": ..., "settings": ...}).

import type { Store } from 'vuex'

type Json = Record<string, any>

interface Euler { alpha: number | string, beta: number | string, gamma: number | string }

interface EditorSpin {
  id: number
  spinType: string
  x: number | string
  y: number | string
  z: number | string
  t1: number | string
  t2: number | string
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
  }
  pulseseq: {
    name: string
    increment: number | string
    emrs: EditorEmr[]
    sections: EditorSection[]
    sequence: string[]
  }
  SimSettings: {
    sample: {
      euler: Euler
      eulerOption: string
      eulerScheme: { zcw: number | string, sphere: number | string }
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
const toRadians = (degrees: unknown) => num(degrees) / 180.0 * Math.PI
const toDegrees = (radians: unknown) => num(radians) / Math.PI * 180.0
const eulerToRadians = (euler: Euler) => ({
  alpha: toRadians(euler.alpha),
  beta: toRadians(euler.beta),
  gamma: toRadians(euler.gamma)
})
const eulerToDegrees = (euler: Json) => ({
  alpha: toDegrees(euler.alpha),
  beta: toDegrees(euler.beta),
  gamma: toDegrees(euler.gamma)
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
    result.spins[spin.id] = {
      type: spin.spinType,
      x: num(spin.x),
      y: num(spin.y),
      z: num(spin.z),
      t1: num(spin.t1),
      t2: num(spin.t2)
    }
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

export function settingsOutput (state: EditorState): Json {
  const { sample, simulation, hardware } = state.SimSettings
  const details = simulation.task.taskDetails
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
    Probe: {
      mas_frequency: num(hardware.probe.masFrequency),
      temperature: num(hardware.probe.temperature),
      mas_increment: num(hardware.probe.masIncrement)
    },
    task: simulation.task.name
  }
  if (result.task === 'Scan1d') result.task = 'scan1d'
  if (result.task === 'Scan2d') result.task = 'scan2d'
  if (sample.eulerOption === 'zcw') {
    result.euler_scheme = {
      zcw: int(sample.eulerScheme.zcw),
      sphere: int(sample.eulerScheme.sphere)
    }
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
      if (details.fieldRange.begin === 0 && details.fieldRange.end === 0 && details.fieldRange.step === 0) {
        result['emr range'] = { ...details.emrRange }
      } else {
        result['field range'] = { ...details.fieldRange }
      }
      break
    case 'scan1d':
      result['task details'] = {
        type: details.type,
        spin: details.spin,
        name: details.name,
        range: { ...details.range }
      }
      break
    case 'scan2d':
      result['task details'] = {
        type1: details.type1,
        spin1: details.spin1,
        name1: details.name1,
        range1: { ...details.range1 },
        type2: details.type2,
        spin2: details.spin2,
        name2: details.name2,
        range2: { ...details.range2 }
      }
      break
    default:
      break
  }
  return result
}

// The whole input as the editor would save or run it.
export function configurationOutput (state: EditorState): Json {
  const pulseseq = pulseseqOutput(state)
  validatePulseReferences(pulseseq)
  return {
    spinsys: spinsysOutput(state),
    pulseseq,
    settings: settingsOutput(state)
  }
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
    const section = sections[name]
    const names: string[] = section.names || []
    const type = section.type.toLowerCase()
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
  for (const name of sequence) {
    if (!has(sections, name)) {
      throw new Error(`Sequence references unknown section [${name}].`)
    }
  }
  Object.keys(sections).forEach(visit)
}

// -------------------------------------------------------------------- input

export function loadSpinsys (store: EditorStore, spinsys: Json): void {
  const dispatch = (action: string, payload?: unknown) => store.dispatch(`spinsys/${action}`, payload)
  dispatch('resetSpinsys')
  dispatch('incrementSpinId')
  dispatch('setSpinsysEuler', eulerToDegrees(spinsys.euler))
  for (const spinId in spinsys.spins) {
    const spin = spinsys.spins[spinId]
    dispatch('addSpin', {
      id: int(spinId),
      x: num(spin.x),
      y: num(spin.y),
      z: num(spin.z),
      spinType: spin.type,
      t1: num(spin.t1),
      t2: num(spin.t2)
    })
    dispatch('incrementSpinId')
  }
  for (const interaction of spinsys.interactions) {
    switch (interaction.name) {
      case 'shielding': case 'Shielding': case 'csa': case 'CSA':
        dispatch('addOneSpinInteraction', {
          name: interaction.name.toLowerCase(),
          tensor: {
            x: num(interaction.entries.x),
            y: num(interaction.entries.y),
            z: num(interaction.entries.z)
          },
          spinId: int(interaction.entries.id),
          euler: eulerToDegrees(interaction.entries.euler)
        })
        break
      default: {
        const twoSpin: Json = {
          name: interaction.name.toLowerCase(),
          spinId1: int(interaction.entries.id1),
          spinId2: int(interaction.entries.id2)
        }
        if (has(interaction.entries, 'value')) {
          twoSpin.value = num(interaction.entries.value)
        }
        dispatch('addTwoSpinInteraction', twoSpin)
        break
      }
    }
    dispatch('resetSpinGroups')
    if (has(spinsys, 'spin-groups')) {
      for (const spinIds of spinsys['spin-groups']) {
        dispatch('addSpinGroup', spinIds)
      }
    }
  }
}

export function loadPulseseq (store: EditorStore, pulseseq: Json): void {
  const dispatch = (action: string, payload?: unknown) => store.dispatch(`pulseseq/${action}`, payload)
  dispatch('resetPulseseq')
  dispatch('setName', has(pulseseq, 'name') ? pulseseq.name : 'Default')
  if (has(pulseseq, 'increment')) {
    dispatch('setIncrement', num(pulseseq.increment))
  }
  for (const compName in pulseseq.components) {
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
  for (const secName in pulseseq.sections) {
    const section: Json = { ...pulseseq.sections[secName] }
    section.name = secName
    section.names = [...(section.names || [])]
    const type = section.type.toLowerCase()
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
  } else if (has(settings, 'eulers')) {
    dispatch('setEulerPowderOption', 'eulers')
    for (const euler of settings.eulers) {
      dispatch('addEuler', eulerToDegrees(euler))
    }
  }
  dispatch('setNumCores', int(settings.ncores))
  dispatch('setAcq', settings.acq)
  dispatch('setTaskName', settings.task)
  if (has(settings, 'Magnet')) {
    dispatch('setMagneticField', num(settings.Magnet.b0))
  }
  if (has(settings, 'Gyrotron')) {
    dispatch('setGyrotronFrequency', num(settings.Gyrotron.em_frequency))
  }
  dispatch('setSimIncrement', num(settings.Probe.mas_increment))
  dispatch('setTemperature', num(settings.Probe.temperature))
  dispatch('setMas', num(settings.Probe.mas_frequency))
  const details = settings['task details']
  const loadRange = (prefix: string, range: Json) => {
    dispatch(`set${prefix}Begin`, num(range.begin))
    dispatch(`set${prefix}End`, num(range.end))
    dispatch(`set${prefix}Step`, num(range.step))
  }
  switch (settings.task) {
    case 'FieldProfile':
      if (has(settings, 'field range')) {
        loadRange('FieldRange', settings['field range'])
      } else if (has(settings, 'emr range')) {
        loadRange('EmrRange', settings['emr range'])
      }
      break
    case 'scan1d': case 'Scan1d':
      dispatch('setScanType', details.type)
      dispatch('setScanName', details.name)
      loadRange('ScanRange', details.range)
      if (has(details, 'spin')) dispatch('setScanSpin', details.spin)
      break
    case 'scan2d': case 'Scan2d':
      dispatch('setScanType1', details.type1)
      dispatch('setScanName1', details.name1)
      loadRange('ScanRange1', details.range1)
      if (has(details, 'spin1')) dispatch('setScanSpin1', details.spin1)
      dispatch('setScanType2', details.type2)
      dispatch('setScanName2', details.name2)
      loadRange('ScanRange2', details.range2)
      if (has(details, 'spin2')) dispatch('setScanSpin2', details.spin2)
      break
    case 'BuildUp': case 'PowderBuildUp': case 'PowderBuildUpEnhancement':
      if (details && has(details, 'sampling_step_size')) {
        dispatch('setSamplingStepSize', int(details.sampling_step_size))
      }
      break
    default:
      break
  }
  if (has(settings, 'field range')) {
    loadRange('FieldRange', settings['field range'])
  } else if (has(settings, 'emr range')) {
    loadRange('EmrRange', settings['emr range'])
  }
}

// Replaces the editor's contents with an input file. Nothing changes if the
// pulse sequence refers to something that does not exist.
export function loadConfiguration (store: EditorStore, content: string): void {
  const configuration = JSON.parse(content)
  const { spinsys, pulseseq, settings } = configuration
  validatePulseReferences(pulseseq)
  loadSpinsys(store, spinsys)
  loadPulseseq(store, pulseseq)
  loadSettings(store, settings)
  setLoaded(store, true)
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
