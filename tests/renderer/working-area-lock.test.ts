// @vitest-environment jsdom
import assert from 'node:assert/strict'
import { test } from 'vitest'
import { mount } from '@vue/test-utils'
import store from '../../src/renderer/store'
import WorkingArea from '../../src/renderer/components/WorkingArea.vue'

const stubs = { SpinsysPanel: true, PulseseqPanel: true, SettingsPanel: true, ResultsPanel: true }

test('a locked editor is inert and says why, except on the Results tab', async () => {
  const wrapper = mount(WorkingArea, { props: { locked: true }, global: { plugins: [store], stubs } })
  const body = () => wrapper.find('.panel-body')
  assert.equal(body().element.hasAttribute('inert'), true)
  assert.ok(body().classes().includes('is-locked'))
  assert.match(wrapper.find('.editing-locked-note').text(), /paused while the simulation runs/)

  await wrapper.find('#tab-Results').trigger('click')
  assert.equal(body().element.hasAttribute('inert'), false)
  assert.equal(wrapper.find('.editing-locked-note').exists(), false)

  await wrapper.find('#tab-Settings').trigger('click')
  assert.equal(body().element.hasAttribute('inert'), true)
  await wrapper.setProps({ locked: false })
  assert.equal(body().element.hasAttribute('inert'), false)
  assert.equal(wrapper.find('.editing-locked-note').exists(), false)
})
