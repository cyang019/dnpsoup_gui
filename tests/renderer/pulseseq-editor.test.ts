// @vitest-environment jsdom
import assert from 'node:assert/strict'
import { beforeEach, test, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import store from '../../src/renderer/store'
import {
  formatDuration, sectionDuration, sectionReaches, sequenceDuration
} from '../../src/renderer/components/WorkingArea/PulseseqManip/usage.js'
import EmrBrief from '../../src/renderer/components/WorkingArea/PulseseqManip/EmrPanel/EmrBrief.vue'
import EditEmr from '../../src/renderer/components/WorkingArea/PulseseqManip/EmrPanel/EditEmr.vue'
import SectionBrief from '../../src/renderer/components/WorkingArea/PulseseqManip/SectionPanel/SectionBrief.vue'
import EditSection from '../../src/renderer/components/WorkingArea/PulseseqManip/SectionPanel/EditSection.vue'
import SequencePanel from '../../src/renderer/components/WorkingArea/PulseseqManip/SequencePanel.vue'

// TOP-DNP's structure: loop = 500 × (train, drep), train = 10 × (p1, d1).
const topDnp = () => [
  { name: 'p1', type: 'Pulse', size: 28, names: ['mw'], params: {} },
  { name: 'drep', type: 'Delay', size: 300000, names: [], params: {} },
  { name: 'd1', type: 'Delay', size: 56, names: [], params: {} },
  { name: 'train', type: 'Section', size: 10, names: ['p1', 'd1'], phase0: { reset: false, seed: 0 }, params: {} },
  { name: 'loop', type: 'Section', size: 500, names: ['train', 'drep'], phase0: { reset: false, seed: 0 }, params: {} }
]

const state = () => store.state.pulseseq
const mountWith = (component: any, props: Record<string, unknown>) =>
  mount(component, { props, global: { plugins: [store] } })

beforeEach(() => {
  store.dispatch('pulseseq/resetPulseseq')
  store.dispatch('pulseseq/addEmr', { name: 'mw', channels: [{ spinType: 'e', frequency: 4e6, phase: 0, offset: 0 }] })
  store.dispatch('pulseseq/addEmr', { name: 'spare', channels: [] })
  for (const section of topDnp()) store.dispatch('pulseseq/addSection', section)
  store.dispatch('pulseseq/addSectionToSequence', 'loop')
  vi.restoreAllMocks()
})

test('durations follow the engine: steps × increment, sections repeat their members', () => {
  const sections = topDnp()
  assert.equal(formatDuration(sectionDuration(sections, 'p1', 1e-9)), '28 ns')
  assert.ok(Math.abs(sectionDuration(sections, 'train', 1e-9) - 840e-9) < 1e-18)
  assert.equal(formatDuration(sectionDuration(sections, 'loop', 1e-9)), '150.4 ms')
  assert.equal(formatDuration(sequenceDuration(sections, ['p1', 'd1'], 1e-9)), '84 ns')
  assert.ok(Number.isNaN(sectionDuration([{ name: 'a', type: 'Section', size: 1, names: ['a'] }], 'a', 1e-9)))
  assert.equal(sectionReaches(sections, 'loop', 'p1'), true)
  assert.equal(sectionReaches(sections, 'p1', 'loop'), false)
})

test('a component in use says where, and explains instead of deleting', async () => {
  const wrapper = mountWith(EmrBrief, { emr: state().emrs[0], emrIndex: 0 })
  assert.match(wrapper.text(), /Used in p1/)
  assert.match(wrapper.text(), /γB₁ 4 MHz, phase 0°/)
  const del = wrapper.get('button[aria-label^="Can\'t delete mw"]')
  assert.equal(del.attributes('aria-disabled'), 'true')
  await del.trigger('click')
  assert.match(wrapper.text(), /mw is used in p1\. Remove it from that section first\./)
  assert.equal(state().emrs.length, 2)

  const spare = mountWith(EmrBrief, { emr: state().emrs[1], emrIndex: 1 })
  assert.match(spare.text(), /Not used by any section yet/)
  await spare.get('button[aria-label="Delete component spare"]').trigger('click')
  assert.deepEqual(state().emrs.map((e: any) => e.name), ['mw'])
})

test('a section shows its length, contents and where it is used', () => {
  const train = mountWith(SectionBrief, { section: state().sections[3] })
  assert.match(train.text(), /Repeats 10× · 840 ns/)
  assert.match(train.text(), /Runs\s*p1\s*d1/)
  assert.match(train.text(), /In loop/)
  const p1 = mountWith(SectionBrief, { section: state().sections[0] })
  assert.match(p1.text(), /28 ns \(28 steps\)/)
  assert.match(p1.text(), /Applies mw/)
  const loop = mountWith(SectionBrief, { section: state().sections[4] })
  assert.match(loop.text(), /In the sequence/)
})

test('deleting a section asks first when the sequence runs it, and refuses when a section contains it', async () => {
  const train = mountWith(SectionBrief, { section: state().sections[3] })
  await train.get('button[aria-label^="Can\'t delete train"]').trigger('click')
  assert.match(train.text(), /train is part of loop/)
  assert.equal(state().sections.length, 5)

  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  const loop = mountWith(SectionBrief, { section: state().sections[4] })
  await loop.get('button[aria-label="Delete section loop"]').trigger('click')
  assert.match(confirm.mock.calls[0][0] as string, /also be removed from the sequence/)
  assert.equal(state().sections.length, 5)
  confirm.mockReturnValue(true)
  await loop.get('button[aria-label="Delete section loop"]').trigger('click')
  assert.equal(state().sections.length, 4)
  assert.deepEqual(state().sequence, [])
})

test('the section editor adds a pulse with its component and labels length in time', async () => {
  const wrapper = mountWith(EditSection, {
    section: { name: '', type: 'Delay', size: 1, names: [], params: {} }, purpose: 'add'
  })
  assert.equal((wrapper.vm as any).tempType, 'Pulse')
  await wrapper.get('input[type="text"]').setValue('p2')
  await wrapper.get('input[type="number"]').setValue(40)
  assert.match(wrapper.text(), /× 1 ns = 40 ns/)
  await wrapper.get('form').trigger('submit')
  assert.match(wrapper.text(), /Choose the component this pulse applies/)
  const selects = wrapper.findAll('select')
  await selects[1].setValue('mw')
  await wrapper.get('form').trigger('submit')
  assert.deepEqual(wrapper.emitted('add-section-finish'), [[true]])
  const added = state().sections.find((s: any) => s.name === 'p2')!
  assert.deepEqual([added.type, added.size, added.names], ['Pulse', 40, ['mw']])
})

test('a section can\'t be given itself or a section that already runs it', () => {
  const wrapper = mountWith(EditSection, { section: state().sections[3], purpose: 'edit' })
  const options = (wrapper.vm as any).memberCandidates
  assert.deepEqual(options, ['p1', 'drep', 'd1'])
})

test('the sequence removes and moves one entry, even when a section repeats', async () => {
  store.dispatch('pulseseq/addSectionToSequence', 'p1')
  store.dispatch('pulseseq/addSectionToSequence', 'loop')
  const wrapper = mountWith(SequencePanel, {})
  assert.match(wrapper.text(), /loop\s*Section, 150\.4 ms/)
  const removes = wrapper.findAll('button[aria-label="Remove loop from the sequence"]')
  assert.equal(removes.length, 2)
  await removes[1].trigger('click')
  assert.deepEqual(state().sequence, ['loop', 'p1'])
  await wrapper.get('button[aria-label="Move p1 earlier"]').trigger('click')
  assert.deepEqual(state().sequence, ['p1', 'loop'])
  assert.equal(wrapper.get('button[aria-label="Move p1 earlier"]').attributes('disabled'), '')
  await wrapper.get('select').setValue('d1')
  assert.deepEqual(state().sequence, ['p1', 'loop', 'd1'])
})

test('the component editor edits channels in place and checks them', async () => {
  const wrapper = mountWith(EditEmr, { emr: state().emrs[0], emrIndex: 0, purpose: 'edit' })
  const numbers = wrapper.findAll('input[type="number"]')
  await numbers[0].setValue(-1)
  await wrapper.get('form').trigger('submit')
  assert.match(wrapper.text(), /can't be negative/)
  await numbers[0].setValue(2e6)
  await numbers[1].setValue(90)
  await wrapper.get('input[type="text"]').setValue('mw2')
  await wrapper.get('form').trigger('submit')
  assert.deepEqual(wrapper.emitted('edit-emr-finish'), [[true]])
  assert.deepEqual(state().emrs[0].channels[0], { spinType: 'e', frequency: 2e6, phase: 90, offset: 0 })
  assert.deepEqual(state().sections[0].names, ['mw2'])
})
