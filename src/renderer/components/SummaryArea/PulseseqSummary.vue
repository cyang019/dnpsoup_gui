<template>
  <section class="summary-section">
    <h3>Pulse sequence</h3>
    <p v-if="name" class="summary-description">{{ name }}</p>
    <dl class="summary-fields">
      <div><dt>Increment</dt><dd>{{ incrementNs }} ns</dd></div>
      <div><dt>Sequence entries</dt><dd>{{ sequence.length }}</dd></div>
    </dl>
  </section>
</template>

<script>
import { mapState } from 'vuex'

export default {
  name: 'pulseseq-summary',
  computed: {
    ...mapState('pulseseq', ['name', 'increment', 'sequence']),
    incrementNs () {
      return Number((this.increment * 1e9).toPrecision(7))
    }
  }
}
</script>
