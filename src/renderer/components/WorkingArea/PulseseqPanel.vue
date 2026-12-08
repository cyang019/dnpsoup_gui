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
    <p class="pulse-intro">
      A sequence is built in three steps. Each step uses what the one before it defines:
      sections apply radiation components, and the sequence runs sections in order.
    </p>
    <ol class="pulse-stages">
      <li class="card stage">
        <div class="card-header pulseseq-header">
          <span class="stage-number" aria-hidden="true">1</span>
          <h3 class="panel-title">Radiation components</h3>
        </div>
        <div class="card-body">
          <p class="stage-hint">
            What the microwave field does to each spin type: its strength (γB₁) and phase.
            A component does nothing until a Pulse or Chirp section uses it.
          </p>
          <emr-panel/>
        </div>
      </li>
      <li class="stage-link" aria-hidden="true"><i class="fas fa-arrow-down"></i> used by sections</li>
      <li class="card stage">
        <div class="card-header pulseseq-header">
          <span class="stage-number" aria-hidden="true">2</span>
          <h3 class="panel-title">Sections</h3>
        </div>
        <div class="card-body">
          <p class="stage-hint">
            Blocks of time, counted in increments of {{ incrementLabel }}. A <strong>Pulse</strong> or
            <strong>Chirp</strong> applies one component, a <strong>Delay</strong> leaves the spins to evolve,
            and a <strong>Section</strong> repeats other sections in order.
          </p>
          <section-panel/>
        </div>
      </li>
      <li class="stage-link" aria-hidden="true"><i class="fas fa-arrow-down"></i> run by the sequence</li>
      <li class="card stage">
        <div class="card-header pulseseq-header">
          <span class="stage-number" aria-hidden="true">3</span>
          <h3 class="panel-title">Sequence</h3>
          <span v-if="sequence.length" class="stage-total">One pass: {{ totalLabel }}</span>
        </div>
        <div class="card-body">
          <p class="stage-hint">
            The sections that run, left to right. A section that is only part of another
            section doesn't need to be here.
          </p>
          <sequence-panel/>
        </div>
      </li>
    </ol>
  </div>
</template>

<script>
import { mapActions, mapState } from 'vuex'

import EmrPanel from './PulseseqManip/EmrPanel.vue'
import SectionPanel from './PulseseqManip/SectionPanel.vue'
import SequencePanel from './PulseseqManip/SequencePanel.vue'
import InputSyncState from './common/InputSyncState.vue'
import { formatDuration, sequenceDuration } from './PulseseqManip/usage.js'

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
      'stateIncrement': state => state.increment,
      'sections': state => state.sections,
      'sequence': state => state.sequence
    }),
    incrementLabel () {
      return formatDuration(Number(this.stateIncrement))
    },
    totalLabel () {
      return formatDuration(sequenceDuration(this.sections, this.sequence, Number(this.stateIncrement)))
    }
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
.pulse-properties {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  margin-bottom: 12px;
  padding: .75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface-subtle);
}

.pulse-intro {
  margin: 0 0 .75rem;
  color: var(--muted);
}

.pulse-stages {
  margin: 0;
  padding: 0;
  list-style: none;
}

.pulseseq-header {
  display: flex;
  align-items: center;
  gap: .6rem;
}

.pulseseq-header h3 {
  margin: 0;
  font-size: 1rem;
}

.stage-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.6rem;
  height: 1.6rem;
  border-radius: 50%;
  background: var(--accent);
  color: #fff;
  font-size: .85rem;
  font-weight: 700;
}

.stage-total {
  margin-left: auto;
  color: var(--muted);
  font-size: .85rem;
  font-weight: 600;
}

.stage .card-body {
  padding: .75rem;
}

.stage-hint {
  margin: 0 0 .65rem;
  color: var(--muted);
  font-size: .85rem;
}

.stage-link {
  padding: .3rem 0 .3rem 1.1rem;
  color: var(--muted);
  font-size: .8rem;
}

@media (min-width: 910px) {
  .pulse-properties {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
