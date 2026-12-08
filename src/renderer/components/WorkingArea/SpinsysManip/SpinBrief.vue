<template>
  <div class="spin-brief">
    <button
      v-if="!showDetails"
      type="button"
      class="spin-chip"
      aria-expanded="false"
      title="Show details"
      @click="showDetails=true"
    >
      <span class="spin-id">#{{ spin.id }}</span> {{ spin.spinType }}
    </button>
    <div v-else>
      <div v-if="!editing" class="card spin-details">
        <div class="card-body">
          <button type="button" class="spin-chip mb-2" aria-expanded="true" title="Hide details" @click="showDetails=false">
            <span class="spin-id">#{{ spin.id }}</span> {{ spin.spinType }}
          </button>
          <div class="d-flex flex-column">
            <div class="p">x: {{spin.x}}, y: {{spin.y}}, z: {{spin.z}}</div>
            <div class="p">t1: {{spin.t1}}, t2: {{spin.t2}}</div>
            <div class="d-flex flex-row justify-content-end">
              <icon-button icon="fas fa-pen" :label="`Edit spin #${spin.id}`" @click="editClicked"/>
              <icon-button icon="far fa-trash-alt" danger :label="`Delete spin #${spin.id}`" @click="deleteClicked"/>
            </div>
          </div>
        </div>
      </div>
      <div v-else>
        <edit-spin
          :spin="spin"
          v-on:edit-spin-finish="editing=false"
        ></edit-spin>
      </div>
    </div>
  </div>
</template>

<script>
import { mapActions, mapState } from 'vuex'
import EditSpin from './EditSpin.vue'
import IconButton from '../common/IconButton.vue'

export default {
  name: 'spin-brief',
  components: {
    EditSpin,
    IconButton
  },
  props: ['spin'],
  data () {
    return {
      showDetails: false,
      editing: false
    }
  },
  computed: {
    ...mapState('spinsys', ['interactions', 'spinGroups']),
    // What deleting this spin also removes.
    dependents () {
      const id = this.spin.id
      const interactions = this.interactions.filter(({ entries }) =>
        'id' in entries ? entries.id === id : entries.id1 === id || entries.id2 === id)
      const parts = []
      if (interactions.length) {
        parts.push(`${interactions.length} interaction${interactions.length > 1 ? 's' : ''} ` +
          `(${[...new Set(interactions.map(i => i.name))].join(', ')})`)
      }
      if (this.spinGroups.length) {
        parts.push(this.spinGroups.length > 1 ? `all ${this.spinGroups.length} spin groups` : 'the spin group')
      }
      return parts
    }
  },
  methods: {
    ...mapActions('spinsys', ['removeSpin']),
    deleteClicked () {
      if (this.dependents.length &&
        !window.confirm(`Delete spin #${this.spin.id} (${this.spin.spinType})? ` +
          `This also deletes ${this.dependents.join(' and ')}.`)) {
        return
      }
      this.removeSpin(this.spin.id)
    },
    editClicked () {
      this.editing = true
    }
  }
}
</script>

<style scoped>
.spin-brief {
  min-width: 0;
  margin: .15rem .3rem .15rem 0;
}

.spin-chip {
  min-height: 30px;
  padding: .25rem .58rem;
  border: 1px solid var(--accent-border);
  border-radius: 7px;
  background: var(--accent-soft);
  color: var(--accent-hover);
  font-weight: 650;
}

.spin-chip:hover {
  border-color: var(--accent);
}

.spin-id {
  opacity: .8;
  font: .73rem var(--mono);
}

.spin-details .card-body {
  padding: .55rem;
  font-size: .84rem;
}
</style>
