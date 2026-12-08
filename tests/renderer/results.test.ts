import assert from 'node:assert/strict'
import { test } from 'vitest'
import { parseResult } from '../../src/renderer/results'
import type { ParsedResult } from '../../src/renderer/results'

// Narrow to a chart, failing the test otherwise.
function chart (result: ParsedResult) {
  assert.equal(result.kind, 'chart')
  return result as Extract<ParsedResult, { kind: 'chart' }>
}

test('reads intensity values, including scientific notation and non-finite output', () => {
  assert.deepEqual(parseResult('# Intensity:\n2.1370937290758184e-05'), {
    title: 'Intensity', kind: 'scalar', value: 2.1370937290758184e-05
  })
  assert.deepEqual(parseResult('# PowderIntensity:\r\n -nan\r\n'), {
    title: 'Powder Intensity', kind: 'scalar', value: null
  })
})

test('plots build-up time against intensity or enhancement', () => {
  for (const [type, yLabel] of [
    ['BuildUp', 'Intensity'], ['PowderBuildUp', 'Intensity'], ['PowderBuildUpEnhancement', 'Enhancement']
  ]) {
    const result = chart(parseResult(`# ${type}:\n# time,intensity\n0,0\n1e-3,inf\n2e-3,0.25`))
    assert.equal(result.xLabel, 'Time (s)')
    assert.equal(result.yLabel, yLabel)
    assert.equal(result.nonFiniteCount, 1)
    assert.deepEqual(result.traces[0]!.x, [0, 1e-3, 2e-3])
    assert.deepEqual(result.traces[0]!.y, [0, null, 0.25])
  }
})

test('uses saved settings to label field profiles and 1D scans', () => {
  const field = '# Field Profile:\n3.35,1'
  assert.equal(chart(parseResult(field, { 'field range': {} })).xLabel, 'Magnetic field (T)')
  assert.equal(chart(parseResult(field, { 'task details': { 'field range': {} } })).xLabel, 'Magnetic field (T)')
  assert.equal(chart(parseResult(field, { 'task details': { 'emr range': {} } })).xLabel, 'EMR frequency (Hz)')
  assert.equal(chart(parseResult(field, { emrs: [] })).xLabel, 'EMR frequency (Hz)')
  assert.equal(chart(parseResult(field)).xLabel, 'Sweep value')
  const scan = chart(parseResult('# scan1d:\n0,1', { 'task details': { name: 'irradiation', type: 'EmrPhase' } }))
  assert.equal(scan.xLabel, 'irradiation · Phase (°)')
  assert.equal(scan.traces[0]!.mode, 'markers')
})

test('constructs a heatmap with rows for the second scan axis', () => {
  const scan = chart(parseResult('# Scan2d:\n2,20,4\n1,10,1\n1,20,nan\n2,10,2', {
    'task details': { type1: 'GammaB1', type2: 'EmrLength' }
  }))
  assert.equal(scan.xLabel, 'γB₁ (Hz)')
  assert.equal(scan.yLabel, 'Length (steps)')
  assert.equal(scan.traces[0]!.type, 'heatmap')
  assert.deepEqual(scan.traces[0]!.x, [1, 2])
  assert.deepEqual(scan.traces[0]!.y, [10, 20])
  assert.deepEqual(scan.traces[0]!.z, [[1, 2], [null, 4]])
  assert.equal(scan.nonFiniteCount, 1)
})

test('plots a sparse 2D scan without expanding it to a dense grid', () => {
  const scan = chart(parseResult('# Scan2d:\n1,1,3\n2,2,4\n3,3,5\n4,4,6\n5,5,7'))
  assert.equal(scan.traces[0]!.mode, 'markers')
  assert.deepEqual((scan.traces[0]!.marker as { color: unknown }).color, [3, 4, 5, 6, 7])
})

test('plots each eigensolver column against time', () => {
  const result = chart(parseResult('# Eigen Values:\n0,1,-1\n1e-6,2,-2\n'))
  assert.deepEqual(result.traces.map(trace => trace.name), ['Eigenvalue 1', 'Eigenvalue 2'])
  assert.deepEqual(result.traces.map(trace => trace.y), [[1, 2], [-1, -2]])
})

test('distinguishes empty, unrecognized, and malformed results', () => {
  assert.deepEqual(parseResult('# Eigen Values:\n'), { title: 'Eigenvalues', kind: 'empty' })
  assert.throws(() => parseResult('# Other:\n0,1'), /Unrecognized DNPSoup result type/)
  assert.throws(() => parseResult('0,1'), /missing a DNPSoup result header/)
  assert.throws(() => parseResult('# BuildUp:\n0,1\n1,2,3'), /columns on line 3/)
  assert.throws(() => parseResult('# BuildUp:\n0,not-a-number'), /Invalid numeric data on line 2/)
  assert.throws(() => parseResult('# Field Profile:\ninf,1'), /Non-finite coordinate on line 2/)
})
