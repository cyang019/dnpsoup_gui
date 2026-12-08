// @vitest-environment jsdom
// The examples that ship with the app open without problems, are unchanged copies
// of dnpsoup's, and open from the toolbar's Examples menu.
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

test.skipIf(!existsSync(dnpsoupExamples))('each bundled example matches its source in dnpsoup', () => {
  for (const example of examples) {
    const source = readFileSync(path.join(dnpsoupExamples, example.source), 'utf8')
    assert.equal(example.content, source, example.source)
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
