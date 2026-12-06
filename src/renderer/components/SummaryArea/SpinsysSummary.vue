<template>
  <section class="summary-section">
    <h3>Spin system</h3>
    <p v-if="composition" class="summary-description">{{ composition }}</p>
    <dl class="summary-fields">
      <div><dt>Spins</dt><dd>{{ spins.length }}</dd></div>
      <div><dt>Interactions</dt><dd>{{ interactions.length }}</dd></div>
    </dl>
  </section>
</template>

<script>
import { mapState } from 'vuex'

export default {
  name: 'spinsys-summary',
  computed: {
    ...mapState('spinsys', ['spins', 'interactions']),
    composition () {
      const counts = new Map()
      for (const spin of this.spins) {
        const species = spin.spinType === 'H1' ? 'H' : spin.spinType
        counts.set(species, (counts.get(species) || 0) + 1)
      }
      return Array.from(counts, ([species, count]) => count === 1 ? species : count + ' × ' + species).join(' · ')
    }
  }
}
</script>
