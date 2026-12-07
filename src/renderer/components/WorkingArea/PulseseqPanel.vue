<template>
  <div id="pulseseq-panel">
    <div class="pulse-properties">
      <input-sync-state
        :name="'Name'"
        :stateValue="stateName"
        :type="'text'"
        v-on:input-sync-state-ok-clicked="setName"
      >
      </input-sync-state>
      <input-sync-state
        :name="'Increment (ns)'"
        :stateValue="stateIncrement * 1e9"
        v-on:input-sync-state-ok-clicked="setIncrementState"
      >
      </input-sync-state>
    </div>
    <div class="pulse-stages">
      <div class="card">
        <div class="card-header pulseseq-header">
          <span class="panel-title">Radiation components</span>
        </div>
        <emr-panel class="card-body"/>
      </div>
      <div class="card">
        <div class="card-header pulseseq-header">
          <span class="panel-title">Sections</span>
        </div>
        <section-panel class="card-body"/>
      </div>
      <div class="card">
        <div class="card-header pulseseq-header">
          <span class="panel-title">Sequence order</span>
        </div>
        <sequence-panel class="card-body"/>
      </div>
    </div>
  </div>
</template>

<script>
import { mapActions, mapState } from 'vuex'

import EmrPanel from './PulseseqManip/EmrPanel.vue'
import SectionPanel from './PulseseqManip/SectionPanel.vue'
import SequencePanel from './PulseseqManip/SequencePanel.vue'
import InputSyncState from './common/InputSyncState.vue'

export default {
  name: 'pulseseq-panel',
  data () {
    return {
      increment: 1.0,
      name: '',

      editName: false,
      editIncrement: false
    }
  },
  computed: {
    ...mapState('pulseseq', {
      'stateName': state => state.name,
      'stateIncrement': state => state.increment
    })
  },
  components: {
    EmrPanel,
    SectionPanel,
    SequencePanel,
    InputSyncState
  },
  methods: {
    ...mapActions('pulseseq', ['setName', 'setIncrement']),

    init () {
      this.increment = parseFloat(this.stateIncrement) * 1e9
      this.name = this.stateName
    },
    setIncrementState (value) {
      this.setIncrement(parseFloat(value) * 1.0e-9)
    }
  },
  mounted () {
    this.init()
  }
}
</script>

<style scoped>
.pulse-properties,
.pulse-stages {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

.pulse-properties {
  margin-bottom: 12px;
  padding: .75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface-subtle);
}

.pulse-stages .card-body {
  padding: .75rem;
}

@media (min-width: 910px) {
  .pulse-properties {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
