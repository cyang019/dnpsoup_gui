import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { test } from 'vitest'
import { inputProblems, schemaVersion } from '../../src/shared/input-schema'

const root = path.resolve(__dirname, '../..')
// The SDK's schema folder: DNPSOUP_PYTHON_SCHEMA in CI, a sibling checkout locally.
const sdkSchema = process.env.DNPSOUP_PYTHON_SCHEMA || path.resolve(root, '../dnpsoup-python/schema')

test('the generated TypeScript types match the schema', () => {
  execFileSync(process.execPath, [path.join(root, 'scripts/schema-types.mjs'), '--check'], { stdio: 'pipe' })
})

test.skipIf(!existsSync(sdkSchema))('the schema files are the SDK\'s', () => {
  const files = readdirSync(sdkSchema).filter(name => name.endsWith('.schema.json')).sort()
  assert.deepEqual(readdirSync(path.join(root, 'schema')).filter(name => name.endsWith('.schema.json')).sort(), files)
  for (const name of files) {
    assert.equal(readFileSync(path.join(root, 'schema', name), 'utf8'), readFileSync(path.join(sdkSchema, name), 'utf8'),
      `schema/${name} differs from dnpsoup-python; copy the SDK's schema files again`)
  }
})

test('problems follow the task and describe each key', () => {
  assert.match(schemaVersion, /^2\./)
  const settings = {
    acq: 'H1', ncores: 1, Magnet: { b0: 9.4 }, b0: 9.4, Gyrotron: { em_frequency: 263e9 },
    Probe: { temperature: 100 }, task: 'scan1d', euler_scheme: { zcw: 2, gamma_cnt: 3 },
    'task details': { type: 'GammaB1', name: 'mw', spin: '', range: { begin: 0, end: 1, step: -1 } }
  }
  assert.deepEqual(inputProblems({ spinsys: { spins: {} }, pulseseq: {}, settings }), [
    'settings: give "Magnet" or "b0", not both.',
    'settings › euler_scheme: "gamma_cnt" needs "sphere".',
    'settings › task details › spin: "" is not one of e, E, H, H1, h, h1, D, D1, d, d1, C13, c13, N14, n14, N15, n15, O17, o17, BulkH, HBulk.',
    'settings › task details › range › step: must be >= 0.'
  ])
  assert.deepEqual(inputProblems({ spinsys: {}, pulseseq: {}, settings: { ...settings, task: 'Sweep' } }),
    ['settings › task: "Sweep" is not one of BuildUp, EigenValues, FieldProfile, Intensity, PowderBuildUp, PowderBuildUpEnhancement, PowderIntensity, Scan1d, Scan2d, scan1d, scan2d.'])
})
