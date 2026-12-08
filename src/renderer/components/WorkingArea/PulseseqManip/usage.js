// How the parts of a pulse sequence refer to each other, as the engine reads them:
// a Pulse or Chirp section applies one radiation component for `size` increments,
// a Delay lasts `size` increments, and a Section repeats its members, in order,
// `size` times. The sequence runs its top-level sections in order.

export const isTimed = type => type === 'Pulse' || type === 'Chirp' || type === 'Delay'

// Sections whose members include `name` (a component for Pulse/Chirp, a section for Section).
export function sectionsUsingComponent (sections, name) {
  return sections
    .filter(section => (section.type === 'Pulse' || section.type === 'Chirp') && (section.names || []).includes(name))
    .map(section => section.name)
}

export function sectionsContaining (sections, name) {
  return sections
    .filter(section => section.name !== name && section.type === 'Section' && (section.names || []).includes(name))
    .map(section => section.name)
}

// Duration of one pass through a section, in seconds; NaN when it can't be worked out
// (a missing member, or a section that contains itself).
export function sectionDuration (sections, name, increment, visiting = new Set()) {
  const section = sections.find(s => s.name === name)
  if (!section || visiting.has(name)) return NaN
  const size = Number(section.size)
  if (isTimed(section.type)) return size * increment
  visiting.add(name)
  let once = 0
  for (const member of section.names || []) {
    once += sectionDuration(sections, member, increment, visiting)
  }
  visiting.delete(name)
  return size * once
}

export function sequenceDuration (sections, sequence, increment) {
  return sequence.reduce((sum, name) => sum + sectionDuration(sections, name, increment), 0)
}

const units = [[1, 's'], [1e-3, 'ms'], [1e-6, 'µs'], [1e-9, 'ns'], [1e-12, 'ps']]

export function formatDuration (seconds) {
  if (!Number.isFinite(seconds)) return '?'
  if (seconds === 0) return '0 s'
  const [scale, unit] = units.find(([scale]) => Math.abs(seconds) >= scale * 0.9995) || units[units.length - 1]
  return `${Number((seconds / scale).toPrecision(4))} ${unit}`
}

export function formatHz (hz) {
  const value = Number(hz)
  if (!Number.isFinite(value)) return `${hz} Hz`
  const abs = Math.abs(value)
  if (abs >= 1e9) return `${Number((value / 1e9).toPrecision(6))} GHz`
  if (abs >= 1e6) return `${Number((value / 1e6).toPrecision(6))} MHz`
  if (abs >= 1e3) return `${Number((value / 1e3).toPrecision(6))} kHz`
  return `${value} Hz`
}

export const listNames = names => names.join(', ')

// Whether section `from` runs section `target`, directly or through other sections.
export function sectionReaches (sections, from, target, seen = new Set()) {
  if (from === target) return true
  if (seen.has(from)) return false
  seen.add(from)
  const section = sections.find(s => s.name === from)
  if (!section || section.type !== 'Section') return false
  return (section.names || []).some(name => sectionReaches(sections, name, target, seen))
}
