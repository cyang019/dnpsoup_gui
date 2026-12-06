<template>
  <div id="working-area" 
    class="mx-2 border-top border-left d-flex flex-column flex-fill p-1"
  >
    <ul class="nav nav-tabs" id="myTab" role="tablist">
      <li class="nav-item"
        v-for="panel in panels"
        v-bind:key="panel"
        @click="currentPanel = panel"
      >
        <div :class="['nav-link', { 'active': currentPanel === panel }]">
          <span>{{panelNames[panel]}}</span>
        </div>
      </li>
    </ul>   
    <keep-alive>
      <component :is="currentPanelComponent" v-bind="panelProps"/>
    </keep-alive>
    <div class="flex-fill"></div>
  </div>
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
    latestResult: { type: String, default: '' }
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
      }
    }
  },
  computed: {
    currentPanelComponent () {
      return this.currentPanel.toLowerCase() + '-panel'
    },
    panelProps () {
      return this.currentPanel === 'Results' ? { latestResult: this.latestResult } : {}
    }
  },
  methods: {
    ...mapActions('spinsys', ['resetSpinsys']),
    ...mapActions('pulseseq', ['resetPulseseq']),
    ...mapActions('SimSettings', ['resetSimSettings'])
  },
  watch: {
    latestResult () {
      this.currentPanel = 'Results'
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
  #working-area {
    overflow: scroll;
  }

  .nav-tabs {
    cursor: pointer;
  }
</style>
