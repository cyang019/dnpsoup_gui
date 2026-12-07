// The validation rules the JSON Schema cannot express (dnpsoup-python
// schema/README.md, "Validation rules"), checked the way the SDK checks them.
// They assume an input that already passed the schema.

type Json = Record<string, any>

// Every spin name the engine reads, and the spin it means.
const SPIN_KINDS: Record<string, string> = {
  e: 'e', E: 'e',
  H: 'H', H1: 'H', h: 'H', h1: 'H',
  D: 'D', D1: 'D', d: 'D', d1: 'D',
  C13: 'C13', c13: 'C13',
  N14: 'N14', n14: 'N14',
  N15: 'N15', n15: 'N15',
  O17: 'O17', o17: 'O17',
  BulkH: 'BulkH', HBulk: 'BulkH'
}
export const spinKind = (name: unknown): string | undefined => SPIN_KINDS[name as string]

// GammaB1, EmrPhase or EmrLength, from any spelling the engine reads.
export function scanKind (type: string): 'GammaB1' | 'EmrPhase' | 'EmrLength' | undefined {
  const bare = type.toLowerCase().replace(/-/g, '').replace(/type$/, '').replace(/^emr/, '')
  return ({ gammab1: 'GammaB1', phase: 'EmrPhase', length: 'EmrLength' } as const)[bare as 'gammab1']
}

const nextToward = (from: number, to: number): number => {
  if (from === to) return from
  const bits = new DataView(new ArrayBuffer(8))
  bits.setFloat64(0, from)
  const raw = bits.getBigInt64(0)
  if (from === 0) return to > 0 ? Number.MIN_VALUE : -Number.MIN_VALUE
  bits.setBigInt64(0, (to > from) === (from > 0) ? raw + 1n : raw - 1n)
  return bits.getFloat64(0)
}

// T3: ordered bounds, and a step that advances through them. A zero step means
// 100 points for a field profile and a step of one for a scan.
function rangeProblems (range: Json, label: string, sweep: 'field' | 'scan'): string[] {
  const { begin, end, step } = range
  if (end < begin) return [`${label}: end (${end}) is before begin (${begin}).`]
  const effective = step < Number.EPSILON ? (sweep === 'field' ? (end - begin) / 99 : step + 1) : step
  if (begin < end) {
    const last = nextToward(end, begin)
    if (!Number.isFinite(effective) || begin + effective <= begin || last + effective <= last) {
      return [`${label}: step is too small to advance from ${begin} to ${end}.`]
    }
  }
  return []
}

function spinsysProblems (spinsys: Json): string[] {
  const problems: string[] = []
  const ids = new Set(Object.keys(spinsys.spins || {}).map(Number))
  const unknown = (label: string, id: number) => {
    if (!ids.has(id)) problems.push(`${label}: spin ${id} does not exist.`)
  }
  ;(spinsys.interactions || []).forEach((interaction: Json, i: number) => {
    const label = `spinsys › interactions › ${i} (${interaction.name})`
    const { entries } = interaction
    if ('id1' in entries) {
      unknown(label, entries.id1)
      unknown(label, entries.id2)
      if (entries.id1 === entries.id2) problems.push(`${label}: couples spin ${entries.id1} to itself.`)
    } else {
      unknown(label, entries.id)
    }
  })
  ;(spinsys['spin-groups'] || []).forEach((group: number[], g: number) => {
    group.forEach(id => unknown(`spinsys › spin-groups › ${g}`, id))
  })
  ;(spinsys['custom-relaxation'] || []).forEach((relaxation: Json, r: number) => {
    relaxation.operator.forEach((operator: Json, o: number) => {
      operator.terms.forEach((term: Json) =>
        unknown(`spinsys › custom-relaxation › ${r} › operator › ${o}`, term.id))
    })
  })
  const kinds = (spinsys.irradiation || []).map(spinKind)
  if (new Set(kinds).size !== kinds.length) {
    problems.push('spinsys › irradiation: lists a spin type more than once.')
  }
  return problems
}

// P4 (P1 to P3 are checked by validatePulseReferences before loading).
function chirpProblems (pulseseq: Json): string[] {
  const problems: string[] = []
  const components = pulseseq.components || {}
  for (const [name, section] of Object.entries<Json>(pulseseq.sections || {})) {
    if (!['chirp', 'chirppulse', 'chirp-pulse'].includes(section.type.toLowerCase())) continue
    const component = components[section.names[0]]
    if (!component) continue
    const channels = new Set(Object.keys(component).map(spinKind))
    if (!channels.has(spinKind(section['spin type']))) {
      problems.push(`pulseseq › sections › ${name}: sweeps "${section['spin type']}", but component "${section.names[0]}" has no such channel.`)
    }
  }
  return problems
}

function settingsProblems (settings: Json, input: Json): string[] {
  const problems: string[] = []
  const details = settings['task details'] || {}
  const pulseseq = input.pulseseq || {}
  const present = new Set(Object.values<Json>(input.spinsys.spins || {}).map(spin => spinKind(spin.type)))
  if (!present.has(spinKind(settings.acq))) {
    problems.push(`settings › acq: "${settings.acq}" is not a spin type in the spin system.`)
  }
  for (const [name, component] of Object.entries<Json>(pulseseq.components || {})) {
    for (const channel of Object.keys(component)) {
      if (!present.has(spinKind(channel))) {
        problems.push(`pulseseq › components › ${name}: drives "${channel}", which is not in the spin system.`)
      }
    }
  }
  if (settings.task === 'FieldProfile') {
    for (const [where, holder] of [['settings', settings], ['settings › task details', details]] as const) {
      for (const key of ['field range', 'emr range']) {
        if (holder[key]) problems.push(...rangeProblems(holder[key], `${where} › ${key}`, 'field'))
      }
    }
  }
  const axes = settings.task.toLowerCase() === 'scan1d'
    ? [['', details.type, details.name, details.spin, details.range]]
    : settings.task.toLowerCase() === 'scan2d'
      ? [1, 2].map(n => [String(n), details[`type${n}`], details[`name${n}`], details[`spin${n}`], details[`range${n}`]])
      : []
  for (const [n, type, name, spin, range] of axes) {
    const at = 'settings › task details'
    const kind = scanKind(type)
    if (kind === 'EmrLength') {
      for (const key of ['begin', 'end', 'step']) {
        const value = range[key]
        if (!Number.isInteger(value) || value < 0 || value >= 2 ** 64) {
          problems.push(`${at} › range${n} › ${key}: an EmrLength range holds non-negative whole numbers.`)
        }
      }
      if (!(name in (pulseseq.sections || {}))) {
        problems.push(`${at} › name${n}: "${name}" is not a section of the pulse sequence.`)
      }
      continue
    }
    problems.push(...rangeProblems(range, `${at} › range${n}`, 'scan'))
    if (spin === undefined) {
      problems.push(`${at} › spin${n}: a ${kind} scan needs a spin channel.`)
    } else if (!(name in (pulseseq.components || {}))) {
      problems.push(`${at} › name${n}: "${name}" is not a component of the pulse sequence.`)
    } else if (!Object.keys(pulseseq.components[name]).map(spinKind).includes(spinKind(spin))) {
      problems.push(`${at} › spin${n}: "${spin}" is not a channel of component "${name}".`)
    }
  }
  return problems
}

// Problems with a schema-valid input; empty when it follows every rule.
export function ruleProblems (input: Json): string[] {
  return [
    ...spinsysProblems(input.spinsys),
    ...chirpProblems(input.pulseseq),
    ...settingsProblems(input.settings, input)
  ]
}
