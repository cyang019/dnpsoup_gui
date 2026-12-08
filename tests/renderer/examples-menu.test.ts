// @vitest-environment jsdom
// The examples that ship with the app open without problems, are copies of dnpsoup's
// in the current layout, and open from the toolbar's Examples menu.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { examples } from '../../src/renderer/examples'

const { default: store } = await import('../../src/renderer/store')
const config = await import('../../src/renderer/simulation-config')
const { default: ControlArea } = await import('../../src/renderer/components/ControlArea.vue')

const dnpsoupExamples = process.env.DNPSOUP_EXAMPLES || path.resolve(__dirname, '../../../dnpsoup/examples')

test('each bundled example opens without problems', () => {
  assert.equal(examples.length, 7)
  for (const example of examples) {
    assert.deepEqual(config.loadConfiguration(store, example.content), [], example.title)
  }
})

const sweeps = ['fields', 'field range', 'emrs', 'emr range']

test('each bundled field profile keeps its sweep in task details', () => {
  for (const example of examples) {
    const { settings } = JSON.parse(example.content)
    assert.deepEqual(sweeps.filter(key => key in settings), [], example.title)
    if (settings.task === 'FieldProfile') {
      assert.equal(sweeps.filter(key => key in settings['task details']).length, 1, example.title)
      // and the editor keeps that sweep when it writes the input back out
      config.loadConfiguration(store, example.content)
      const written = JSON.parse(config.serializeConfiguration(store.state)).settings['task details']
      for (const key of sweeps.filter(key => key in settings['task details'])) {
        assert.deepEqual(written[key], settings['task details'][key], example.title)
      }
    }
  }
})

// Each copy is its dnpsoup source with only a FieldProfile sweep moved into `task details`.
test.skipIf(!existsSync(dnpsoupExamples))('each bundled example matches its source in dnpsoup', () => {
  for (const example of examples) {
    const expected = JSON.parse(readFileSync(path.join(dnpsoupExamples, example.source), 'utf8'))
    const moved = Object.fromEntries(sweeps.filter(key => key in expected.settings)
      .map(key => [key, expected.settings[key]]))
    if (Object.keys(moved).length) {
      for (const key of Object.keys(moved)) delete expected.settings[key]
      expected.settings['task details'] = moved
    }
    assert.deepEqual(JSON.parse(example.content), expected, example.source)
  }
})

test('the Examples menu opens a chosen example', async () => {
  const wrapper = mount(ControlArea, { global: { plugins: [store] } })
  await flushPromises()
  const editor = wrapper.vm as InstanceType<typeof ControlArea> & Record<string, any>
  editor.resetClicked()
  const menuButton = wrapper.find('.examples-menu > button')
  assert.equal(wrapper.find('#examples-list').exists(), false)

  await menuButton.trigger('click')
  const items = wrapper.findAll('.example-item')
  assert.deepEqual(items.map(item => item.find('strong').text()), examples.map(e => e.title))

  await items[2].trigger('click') // Cross effect
  assert.equal(wrapper.find('#examples-list').exists(), false)
  assert.deepEqual(editor.problems, [])
  const opened = JSON.parse(config.serializeConfiguration(store.state))
  assert.equal(opened.settings.task, 'FieldProfile')
  assert.equal(Object.values(opened.spinsys.spins).filter((s: any) => s.type === 'e').length, 2)

  editor.runStatus = 'running'
  await flushPromises()
  assert.equal(menuButton.attributes('disabled'), '')
  editor.runStatus = 'completed'
  await flushPromises()
  assert.equal(menuButton.attributes('disabled'), undefined)
})
