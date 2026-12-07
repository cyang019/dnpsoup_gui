<template>
  <section class="summary-section">
    <h3>Simulation</h3>
    <dl class="summary-fields">
      <div><dt>Task</dt><dd>{{ taskName && taskName !== 'Default' ? taskLabel(taskName) : 'Select a task' }}</dd></div>
      <div><dt>Magnetic field</dt><dd>{{ magneticField }} T</dd></div>
      <div v-if="mas > 0"><dt>MAS frequency</dt><dd>{{ mas }} Hz</dd></div>
      <div v-if="eulerOption === 'zcw'"><dt>Orientations</dt><dd>ZCW {{ eulerZcw }}<template v-if="gammaCount != null">, {{ gammaCount }} γ</template></dd></div>
      <div v-if="eulerOption === 'eulers'"><dt>Orientations</dt><dd>{{ eulers.length }} custom</dd></div>
    </dl>
  </section>
</template>

<script>
import { mapState } from 'vuex'
import { taskLabel } from '../../results'

export default {
  name: 'settings-summary',
  methods: { taskLabel },
  computed: {
    ...mapState('SimSettings', {
      taskName: state => state.simulation.task.name,
      magneticField: state => state.hardware.magnet.b0,
      eulerOption: state => state.sample.eulerOption,
      eulerZcw: state => state.sample.eulerScheme.zcw,
      gammaCount: state => state.sample.eulerScheme.gammaCnt,
      eulers: state => state.sample.eulers,
      mas: state => state.hardware.probe.masFrequency
    })
  }
}
</script>
