// @vitest-environment jsdom
import assert from 'node:assert/strict'
import { test } from 'vitest'
import { mount } from '@vue/test-utils'
import store from '../../src/renderer/store'
import SectionMemberName from '../../src/renderer/components/WorkingArea/PulseseqManip/SectionPanel/SectionMemberName.vue'

test('choosing a new member name reports it to the section editor', async () => {
  store.dispatch('pulseseq/resetPulseseq')
  store.dispatch('pulseseq/addEmr', { name: 'mw', channels: [] })
  store.dispatch('pulseseq/addEmr', { name: 'rf', channels: [] })
  const wrapper = mount(SectionMemberName, {
    props: { name: 'mw', type: 'Pulse', nameContainer: 'drive' },
    global: { plugins: [store] }
  })

  await wrapper.find('.fa-pen').trigger('click')
  await wrapper.find('select').setValue('rf')
  assert.deepEqual(wrapper.emitted('rename-member'), [['rf']])

  await wrapper.find('.fa-pen').trigger('click')
  await wrapper.find('select').setValue('')
  assert.equal(wrapper.emitted('rename-member')!.length, 1)
  assert.match(wrapper.text(), /non-empty name/)
})
