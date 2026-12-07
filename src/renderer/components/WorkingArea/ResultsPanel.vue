<template>
  <section class="results-panel" aria-label="Simulation results">
    <header class="results-header">
      <div class="results-heading">
        <h2 v-if="result">{{ result.title }}</h2>
        <span v-if="resultPath" class="result-file" :title="resultPath">{{ resultFilename }}</span>
      </div>
      <button class="btn btn-sm btn-outline-secondary" :disabled="loading" @click="openResult">
        <i class="far fa-folder-open" aria-hidden="true"></i>
        Open Result File…
      </button>
    </header>

    <p v-if="loading" class="text-muted" role="status">Loading result…</p>
    <p v-else-if="error" class="text-danger" role="alert">{{ error }}</p>
    <p v-else-if="!result" class="text-muted">Run a simulation or open a DNPSoup result file.</p>
    <p v-else-if="result.kind === 'empty'" class="text-muted">This result contains no data points.</p>

    <div v-if="result && result.kind === 'scalar'" class="result-value">
      {{ result.value === null ? 'Non-finite value' : result.value }}
    </div>
    <p v-if="isChart && result.nonFiniteCount" class="text-muted mb-1">
      Non-finite values ({{ result.nonFiniteCount }}) are omitted from the plot.
    </p>
    <div v-show="isChart" ref="plot" class="result-plot" role="group" :aria-label="plotLabel"></div>
  </section>
</template>

<script>
import plotly from 'plotly.js-dist'
import { parseResult } from '../../results'

export default {
  name: 'results-panel',
  props: {
    latestResult: { type: String, default: '' }
  },
  data () {
    return {
      result: null,
      resultPath: '',
      loading: false,
      error: '',
      request: 0,
      active: false
    }
  },
  computed: {
    resultFilename () {
      return this.resultPath.split(/[\\/]/).pop()
    },
    isChart () {
      return this.result && this.result.kind === 'chart'
    },
    plotLabel () {
      return this.isChart ? `${this.result.title} plot` : null
    }
  },
  watch: {
    latestResult: {
      immediate: true,
      handler (value) {
        if (value && window.dnpsoupDesktop) {
          this.loadResult(() => window.dnpsoupDesktop.readResult())
        }
      }
    },
    result () {
      this.drawPlot()
    }
  },
  activated () {
    this.active = true
    this.drawPlot()
  },
  deactivated () {
    this.active = false
  },
  beforeDestroy () {
    if (this.$refs.plot) plotly.purge(this.$refs.plot)
  },
  methods: {
    openResult () {
      if (!window.dnpsoupDesktop) {
        this.error = 'Open result files in the DNPSoup desktop app.'
        return
      }
      return this.loadResult(() => window.dnpsoupDesktop.openResult())
    },
    async loadResult (read) {
      const request = ++this.request
      this.loading = true
      try {
        const file = await read()
        if (request !== this.request || !file) return
        this.resultPath = file.path
        this.result = null
        this.error = ''
        this.result = Object.freeze(parseResult(file.text, file.settings))
      } catch (error) {
        if (request === this.request) this.error = error.message
      } finally {
        if (request === this.request) this.loading = false
      }
    },
    async drawPlot () {
      await this.$nextTick()
      const plot = this.$refs.plot
      const result = this.result
      if (!this.active || !plot) return
      if (!this.isChart) {
        if (plot.data) plotly.purge(plot)
        return
      }
      try {
        await plotly.react(plot, result.traces, {
          autosize: true,
          margin: { l: 50, r: 24, t: 28, b: 48 },
          xaxis: { title: result.xLabel, automargin: true },
          yaxis: { title: result.yLabel, automargin: true },
          showlegend: result.traces.length > 1,
          legend: { orientation: 'h', y: -0.22 },
          font: { family: 'system-ui, sans-serif', size: 12, color: '#172b49' },
          colorway: ['#245abb', '#5881bc', '#b95022', '#8757a5']
        }, { responsive: true, displaylogo: false })
      } catch (error) {
        if (result === this.result) this.error = `Could not draw the result. ${error.message}`
      }
    }
  }
}
</script>

<style scoped>
.results-panel {
  min-width: 0;
}

.results-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: .65rem 1rem;
  padding-bottom: .85rem;
  margin-bottom: .9rem;
  border-bottom: 1px solid var(--border);
}

.results-heading h2 {
  margin: 0;
  color: var(--text);
  font-size: 1.25rem;
}

.result-file {
  color: var(--muted);
  font-size: .85rem;
  overflow-wrap: anywhere;
}

.result-value {
  padding: 1.2rem 1.35rem;
  border: 1px solid var(--accent-border);
  border-radius: var(--radius);
  background: var(--accent-soft);
  color: var(--accent-hover);
  font-family: var(--mono);
  font-size: clamp(1.15rem, 3vw, 2rem);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.result-plot {
  width: 100%;
  height: clamp(280px, 50vh, 440px);
}
</style>
