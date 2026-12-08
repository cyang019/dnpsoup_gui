interface ResultFormat {
  title: string
  // Columns per data row; eigenvalue results take theirs from the first row.
  columns?: number
  x?: string
  y?: string
}

type Cell = number | null
type Row = Cell[]
type Settings = Record<string, unknown>

export interface Trace {
  type: 'scatter' | 'heatmap'
  [key: string]: unknown
}

export type ParsedResult =
  | { title: string, kind: 'empty' }
  | { title: string, kind: 'scalar', value: Cell }
  | {
    title: string
    kind: 'chart'
    nonFiniteCount: number
    xLabel?: string
    yLabel?: string
    traces: Trace[]
  }

const formats: Record<string, ResultFormat> = {
  intensity: { title: 'Intensity', columns: 1 },
  powderintensity: { title: 'Powder Intensity', columns: 1 },
  buildup: { title: 'Build-up', columns: 2, x: 'Time (s)', y: 'Intensity' },
  powderbuildup: { title: 'Powder Build-up', columns: 2, x: 'Time (s)', y: 'Intensity' },
  powderbuildupenhancement: { title: 'Powder Build-up Enhancement', columns: 2, x: 'Time (s)', y: 'Enhancement' },
  fieldprofile: { title: 'Field Profile', columns: 2, y: 'Enhancement' },
  scan1d: { title: '1D Scan', columns: 2, y: 'Enhancement' },
  scan2d: { title: '2D Scan', columns: 3 },
  eigenvalues: { title: 'Eigenvalues', x: 'Time (s)', y: 'Eigenvalue' }
}

function normalize (value: unknown): string {
  return String(value).toLowerCase().replace(/[\s_-]/g, '')
}

export function taskLabel (task: string): string {
  const type = normalize(task)
  return Object.prototype.hasOwnProperty.call(formats, type) ? formats[type]!.title : task
}

function scanAxis (details: Settings, suffix: string, fallback: string): string {
  const type = normalize(details['type' + suffix] || '').replace(/type$/, '')
  const names: Record<string, string> = {
    gammab1: 'γB₁ (Hz)',
    emrgammab1: 'γB₁ (Hz)',
    emrphase: 'Phase (°)',
    emrlength: 'Length (steps)'
  }
  const label = names[type] || fallback
  const name = details['name' + suffix]
  return name ? `${name} · ${label}` : label
}

// The sweep is in `task details` (schema v2) or, in older files, at the top level.
function fieldAxis (settings: Settings): string {
  const details = settings['task details']
  const sweep = { ...settings, ...(details && typeof details === 'object' ? details as Settings : {}) }
  if ('fields' in sweep || 'field range' in sweep) return 'Magnetic field (T)'
  if ('emrs' in sweep || 'emr range' in sweep) return 'EMR frequency (Hz)'
  return 'Sweep value'
}

function parseCell (cell: string, lineNumber: number): Cell {
  if (/^[+-]?(?:nan|inf(?:inity)?)$/i.test(cell)) return null
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(cell) || !Number.isFinite(Number(cell))) {
    throw new Error(`Invalid numeric data on line ${lineNumber}.`)
  }
  return Number(cell)
}

// Scan2d rows are [axis 1, axis 2, value]; the axes are always finite numbers.
function scanTrace (rows: Row[]): Trace {
  const x = [...new Set(rows.map(row => row[0] as number))].sort((a, b) => a - b)
  const y = [...new Set(rows.map(row => row[1] as number))].sort((a, b) => a - b)
  const xIndex = new Map(x.map((value, index) => [value, index]))
  const yIndex = new Map(y.map((value, index) => [value, index]))
  const colorbar = { title: 'Enhancement' }
  const colorscale = 'Blues'
  const cells = x.length * y.length
  // A point plot keeps sparse scans from allocating a large, mostly empty grid.
  const cellIndex = (row: Row) => yIndex.get(row[1] as number)! * x.length + xIndex.get(row[0] as number)!
  const occupied = new Set(rows.map(cellIndex))
  if (cells > rows.length * 4 || occupied.size !== rows.length) {
    const points = rows.filter(row => row[2] !== null)
    return {
      type: 'scatter',
      mode: 'markers',
      x: points.map(row => row[0]),
      y: points.map(row => row[1]),
      marker: { color: points.map(row => row[2]), colorscale, colorbar, showscale: true, size: 9 },
      text: points.map(row => `Enhancement: ${row[2]}`)
    }
  }
  const z: Cell[][] = y.map(() => x.map(() => null))
  for (const row of rows) z[yIndex.get(row[1] as number)!]![xIndex.get(row[0] as number)!] = row[2] ?? null
  return { type: 'heatmap', x, y, z, colorscale, colorbar, hoverongaps: false }
}

export function parseResult (text: string, settings: Settings | null = {}): ParsedResult {
  const lines = text.split('\n')
  const headerIndex = lines.findIndex(line => line.trim())
  const header = headerIndex < 0 ? '' : lines[headerIndex]!.trim()
  if (!header.startsWith('#')) throw new Error('This file is missing a DNPSoup result header.')
  const type = normalize(header.slice(1).trim().replace(/:$/, ''))
  const format = Object.prototype.hasOwnProperty.call(formats, type) ? formats[type] : undefined
  if (!format) throw new Error(`Unrecognized DNPSoup result type: ${header.slice(1).trim()}`)

  const rows: Row[] = []
  let columns = format.columns
  let nonFiniteCount = 0
  const axisColumns = type === 'scan2d' ? 2 : (columns === 1 ? 0 : 1)
  for (let index = headerIndex + 1; index < lines.length; index++) {
    const line = lines[index]!.trim()
    if (!line || line.startsWith('#')) continue
    const cells = line.split(',')
    if (columns === undefined) columns = cells.length
    if (cells.length !== columns || (type === 'eigenvalues' && columns < 2)) {
      throw new Error(`Unexpected number of columns on line ${index + 1}.`)
    }
    const row = cells.map(cell => parseCell(cell.trim(), index + 1))
    if (row.slice(0, axisColumns).includes(null)) throw new Error(`Non-finite coordinate on line ${index + 1}.`)
    nonFiniteCount += row.filter(value => value === null).length
    rows.push(row)
  }

  const { title } = format
  if (!rows.length) return { title, kind: 'empty' }
  if (columns === 1) {
    if (rows.length !== 1) throw new Error('An intensity result should contain a single value.')
    return { title, kind: 'scalar', value: rows[0]![0] ?? null }
  }

  settings = settings || {}
  const details = (settings['task details'] || {}) as Settings
  const chart = { title, kind: 'chart' as const, nonFiniteCount, xLabel: format.x, yLabel: format.y }
  if (type === 'scan2d') {
    return {
      ...chart,
      xLabel: scanAxis(details, '1', 'Scan axis 1'),
      yLabel: scanAxis(details, '2', 'Scan axis 2'),
      traces: [scanTrace(rows)]
    }
  }
  if (type === 'fieldprofile') chart.xLabel = fieldAxis(settings)
  if (type === 'scan1d') chart.xLabel = scanAxis(details, '', 'Scan value')
  const x = rows.map(row => row[0])
  const traces: Trace[] = Array.from({ length: columns! - 1 }, (_, index) => ({
    type: 'scatter',
    mode: rows.length === 1 ? 'markers' : 'lines',
    name: type === 'eigenvalues' ? `Eigenvalue ${index + 1}` : chart.yLabel,
    x,
    y: rows.map(row => row[index + 1])
  }))
  return { ...chart, traces }
}
