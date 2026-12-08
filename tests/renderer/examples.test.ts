// @vitest-environment jsdom
// Every complete input in dnpsoup/examples opens without problems and saves
// with every value it had (a field profile's sweep moves into `task details`). DNPSOUP_EXAMPLES names the folder (CI); locally a
// sibling dnpsoup checkout is used when there is one.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { test } from 'vitest'

const { default: store } = await import('../../src/renderer/store')
const config = await import('../../src/renderer/simulation-config')

const examples = process.env.DNPSOUP_EXAMPLES || path.resolve(__dirname, '../../../dnpsoup/examples')

function inputs (folder: string): string[] {
  return readdirSync(folder).flatMap(name => {
    const file = path.join(folder, name)
    return statSync(file).isDirectory() ? inputs(file) : file.endsWith('.json') ? [file] : []
  })
}

// Values of `file` that `saved` lacks or changed (angles go through degrees, so
// numbers may differ in the last bits).
function changes (file: unknown, saved: unknown, at: string, found: string[]) {
  if (file && typeof file === 'object') {
    for (const [key, value] of Object.entries(file)) {
      changes(value, (saved as Record<string, unknown> | undefined)?.[key], `${at}/${key}`, found)
    }
  } else if (typeof file === 'number' && typeof saved === 'number') {
    if (Math.abs(file - saved) > 1e-12 * Math.max(1, Math.abs(file))) found.push(`${at}: ${file} -> ${saved}`)
  } else if (file !== saved) {
    found.push(`${at}: ${JSON.stringify(file)} -> ${JSON.stringify(saved)}`)
  }
}

// Where the editor saves a value the file had elsewhere: a field profile's
// top-level sweep goes into `task details` (schema v2).
function upgraded (input: any) {
  const settings = input.settings
  if (settings.task !== 'FieldProfile') return input
  for (const key of ['fields', 'field range', 'emrs', 'emr range']) {
    if (key in settings) {
      settings['task details'] = { ...settings['task details'], [key]: settings[key] }
      delete settings[key]
    }
  }
  return input
}

test.skipIf(!existsSync(examples))('every example opens without problems and saves unchanged', () => {
  let checked = 0
  for (const file of inputs(examples)) {
    const content = readFileSync(file, 'utf8')
    const input = JSON.parse(content)
    if (!input.spinsys || !input.pulseseq || !input.settings) continue // a spin system, pulse sequence or settings file alone
    const name = path.relative(examples, file)
    assert.deepEqual(config.loadConfiguration(store, content), [], name)
    const found: string[] = []
    changes(upgraded(input), JSON.parse(config.serializeConfiguration(store.state)), '', found)
    assert.deepEqual(found, [], name)
    checked++
  }
  assert.ok(checked > 1000, `only ${checked} inputs in ${examples}`)
}, 300_000)
