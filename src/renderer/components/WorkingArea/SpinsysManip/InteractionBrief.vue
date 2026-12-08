<template>
  <div class="interaction-brief">
    <button
      v-if="!showDetails"
      type="button"
      class="interaction-chip"
      aria-expanded="false"
      title="Show details"
      @click="showDetails=true"
    >
      <span class="interaction-ids">{{ genIndicesRepresentation() }}</span> {{ interaction.name }}
    </button>
    <div v-else class="card interaction-details">
      <button type="button" class="interaction-chip mb-2" aria-expanded="true" title="Hide details" @click="showDetails=false">
        <span class="interaction-ids">{{ genIndicesRepresentation() }}</span> {{ interaction.name }}
      </button>
      <div v-if="hasEllipsoid">
        xx: {{ interaction.entries.x }}, yy: {{ interaction.entries.y }}, zz: {{ interaction.entries.z }}
      </div>
      <div v-if="hasEuler">
        Euler: {{ interaction.entries.euler.alpha }}, {{ interaction.entries.euler.beta }}, {{ interaction.entries.euler.gamma }}
      </div>
      <div class="d-flex justify-content-end">
        <button type="button" class="btn btn-light btn-sm" aria-label="Delete interaction" title="Delete interaction" @click="removeInteraction(interaction.id)">
          <i class="far fa-trash-alt" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { mapActions } from 'vuex'

export default {
  name: 'interaction-brief',
  props: ['interaction'],
  data () {
    return {
      showDetails: false,
      hasEuler: this.interaction.entries.hasOwnProperty('euler'),
      hasEllipsoid: this.interaction.entries.hasOwnProperty('x'),

      ids: this.interaction.entries.hasOwnProperty('id') ? [this.interaction.entries.id] : [this.interaction.entries.id1, this.interaction.entries.id2]
    }
  },
  methods: {
    ...mapActions('spinsys', ['removeInteraction']),

    genIndicesRepresentation () {
      return this.ids.join('-')
    }
  }
}
</script>

<style scoped>
.interaction-brief {
  min-width: 0;
  margin: .15rem .3rem .15rem 0;
}

.interaction-chip {
  min-height: 30px;
  padding: .25rem .58rem;
  border: 1px solid #cddde5;
  border-radius: 7px;
  background: #eff5fa;
  color: #254f70;
  font-weight: 650;
}

.interaction-chip:hover {
  border-color: #759ab4;
}

.interaction-ids {
  opacity: .8;
  font: .73rem var(--mono);
}

.interaction-details {
  padding: .55rem;
  font-size: .84rem;
}
</style>
