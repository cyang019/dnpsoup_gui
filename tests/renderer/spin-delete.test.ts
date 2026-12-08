// @vitest-environment jsdom
import assert from 'node:assert/strict'
import { test, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import store from '../../src/renderer/store'
import SpinBrief from '../../src/renderer/components/WorkingArea/SpinsysManip/SpinBrief.vue'

const spin = (id: number, spinType: string) =>
  ({ id, spinType, x: 0, y: 0, z: id, t1: 1, t2: 1e-3 })

test('deleting a spin names what goes with it and asks first', async () => {
  store.dispatch('spinsys/resetSpinsys')
  store.commit('spinsys/newSpin', spin(1, 'e'))
  store.commit('spinsys/newSpin', spin(2, 'H'))
  store.commit('spinsys/newTwoSpinInteraction', { name: 'hyperfine', spinId1: 1, spinId2: 2 })
  store.commit('spinsys/addSpinGroup', [1, 2])

  const wrapper = mount(SpinBrief, { props: { spin: store.state.spinsys.spins[1] }, global: { plugins: [store] } })
  await wrapper.get('button[title="Show details"]').trigger('click')
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  await wrapper.get('button[aria-label="Delete spin #2"]').trigger('click')
  assert.equal(confirm.mock.calls[0][0],
    'Delete spin #2 (H1)? This also deletes 1 interaction (hyperfine) and the spin group.')
  assert.equal(store.state.spinsys.spins.length, 2)

  confirm.mockReturnValue(true)
  await wrapper.get('button[aria-label="Delete spin #2"]').trigger('click')
  assert.equal(store.state.spinsys.spins.length, 1)
  assert.equal(store.state.spinsys.interactions.length, 0)
  confirm.mockRestore()
})
