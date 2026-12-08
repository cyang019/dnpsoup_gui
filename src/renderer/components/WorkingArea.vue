<template>
  <section id="working-area" class="editor-surface">
    <div class="workspace-tabs" role="tablist" aria-label="Simulation workspace">
      <button
        v-for="(panel, index) in panels"
        :id="`tab-${panel}`"
        :key="panel"
        ref="tabButtons"
        type="button"
        role="tab"
        class="nav-item workspace-tab"
        :class="{ 'is-selected': currentPanel === panel }"
        :aria-selected="currentPanel === panel"
        :aria-controls="currentPanel === panel ? 'workspace-panel' : null"
        :tabindex="currentPanel === panel ? 0 : -1"
        @click="currentPanel = panel"
        @keydown="navigateTabs($event, index)"
      >
        <i :class="panelIcons[panel]" aria-hidden="true"></i>
        {{ panelNames[panel] }}
      </button>
    </div>
    <div id="workspace-panel" class="editor-content" role="tabpanel" :aria-labelledby="`tab-${currentPanel}`">
      <h1>{{ panelNames[currentPanel] }}</h1>
      <p v-if="editingLocked" class="editing-locked-note" role="status">
        <i class="fas fa-lock" aria-hidden="true"></i>
        Editing is paused while the simulation runs. Cancel it to make changes.
      </p>
      <div class="panel-body" :class="{ 'is-locked': editingLocked }" :inert="editingLocked || undefined">
        <keep-alive>
          <component :is="currentPanelComponent" v-bind="panelProps"/>
        </keep-alive>
      </div>
    </div>
  </section>
</template>

<script>
import { mapActions } from 'vuex'
import SpinsysPanel from './WorkingArea/SpinsysPanel.vue'
import PulseseqPanel from './WorkingArea/PulseseqPanel.vue'
import SettingsPanel from './WorkingArea/SettingsPanel.vue'
import ResultsPanel from './WorkingArea/ResultsPanel.vue'

export default {
  name: 'working-area',
  props: {
    latestResult: { type: String, default: '' },
    locked: { type: Boolean, default: false }
  },
  components: {
    SpinsysPanel,
    PulseseqPanel,
    SettingsPanel,
    ResultsPanel
  },
  data () {
    return {
      currentPanel: 'Spinsys',
      panels: [
        'Spinsys',
        'Pulseseq',
        'Settings',
        'Results'
      ],
      panelNames: {
        'Spinsys': 'Spin System',
        'Pulseseq': 'Pulse Sequence',
        'Settings': 'Settings',
        'Results': 'Results'
      },
      panelIcons: {
        Spinsys: 'fas fa-atom',
        Pulseseq: 'fas fa-wave-square',
        Settings: 'fas fa-sliders-h',
        Results: 'fas fa-chart-line'
      }
    }
  },
  computed: {
    currentPanelComponent () {
      return this.currentPanel.toLowerCase() + '-panel'
    },
    // The input can't change during a run; the Results tab stays usable.
    editingLocked () {
      return this.locked && this.currentPanel !== 'Results'
    },
    panelProps () {
      return this.currentPanel === 'Results' ? { latestResult: this.latestResult } : {}
    }
  },
  methods: {
    ...mapActions('spinsys', ['resetSpinsys']),
    ...mapActions('pulseseq', ['resetPulseseq']),
    ...mapActions('SimSettings', ['resetSimSettings']),
    navigateTabs (event, index) {
      const count = this.panels.length
      const positions = {
        ArrowLeft: (index + count - 1) % count,
        ArrowRight: (index + 1) % count,
        Home: 0,
        End: count - 1
      }
      const next = positions[event.key]
      if (!Number.isInteger(next)) return
      event.preventDefault()
      this.currentPanel = this.panels[next]
      this.$nextTick(() => this.$refs.tabButtons[next].focus())
    }
  },
  watch: {
    latestResult () {
      this.currentPanel = 'Results'
    },
    currentPanel () {
      this.$emit('panel-change')
    }
  },
  mounted () {
    this.resetSpinsys()
    this.resetPulseseq()
    this.resetSimSettings()
  }
}
</script>

<style scoped>
.editor-surface {
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: 0 2px 8px rgb(33 61 73 / 4%);
}

.workspace-tabs {
  display: flex;
  gap: .2rem;
  overflow-x: auto;
  padding: .35rem .7rem 0;
  border-bottom: 1px solid var(--border);
  border-radius: var(--radius) var(--radius) 0 0;
  background: var(--surface-subtle);
}

.workspace-tab {
  display: inline-flex;
  align-items: center;
  gap: .45rem;
  flex-shrink: 0;
  min-height: 42px;
  padding: .5rem .7rem;
  border: 0;
  border-bottom: 3px solid transparent;
  border-radius: 5px 5px 0 0;
  background: transparent;
  color: var(--muted);
  font-size: .875rem;
  font-weight: 650;
  white-space: nowrap;
}

.workspace-tab:hover,
.workspace-tab.is-selected {
  background: var(--accent-soft);
  color: var(--accent-hover);
}

.workspace-tab.is-selected {
  border-bottom-color: var(--accent);
}

.editor-content {
  min-width: 0;
  padding: clamp(11px, 2.25vw, 24px);
}

.panel-body.is-locked {
  opacity: .55;
  filter: grayscale(.4);
  user-select: none;
}

.editing-locked-note {
  display: flex;
  align-items: center;
  gap: .45rem;
  margin: 0 0 .85rem;
  padding: .5rem .75rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface-subtle);
  color: var(--muted);
  font-size: .9rem;
}

.editor-content h1 {
  margin: 0 0 .85rem;
  font-size: clamp(1.35rem, 2.2vw, 1.8rem);
  font-weight: 720;
  letter-spacing: -.035em;
}

@media (max-width: 620px) {
  .workspace-tab {
    padding-inline: .45rem;
  }
  }
</style>
