<template>
  <div id='spinsys-canvas'>
    <div ref="plot" class="plot-area" role="group" aria-label="Interactive spin geometry plot"></div>
  </div>
</template>

<script>
import plotly from '../../../plotly'
import { mapState } from 'vuex'

export default {
  name: 'spinsys-canvas',
  computed: {
    ...mapState('spinsys', ['spins', 'interactions'])
  },
  data () {
    return {
      chart: {
        traces: [],
        layout: this.genDefaultLayout()
      }
    }
  },
  methods: {
    genDefaultLayout () {
      return {
        autosize: true,
        paper_bgcolor: '#f5f8fd',
        showlegend: false,
        font: {
          family: 'system-ui, sans-serif',
          size: 12
        },
        margin: {
          l: 2,
          r: 2,
          b: 0,
          t: 0
        },
        scene: {
          aspectratio: {
            x: 1,
            y: 1,
            z: 1
          },
          camera: {
            center: {
              x: 0,
              y: 0,
              z: 0
            },
            eye: {
              x: 1.25,
              y: -2.5,
              z: 1.25
            },
            up: {
              x: 0,
              y: 0,
              z: 1
            }
          },
          xaxis: {
            title: 'X (Å)',
            backgroundcolor: '#f5f8fd',
            type: 'linear',
            zeroline: true,
            range: [-1, 1]
          },
          yaxis: {
            title: 'Y (Å)',
            backgroundcolor: '#f5f8fd',
            type: 'linear',
            zeroline: true,
            range: [-1, 1]
          },
          zaxis: {
            title: 'Z (Å)',
            backgroundcolor: '#f5f8fd',
            type: 'linear',
            zeroline: true,
            range: [-1, 1]
          }
        }
      }
    },
    deriveSpinTypeColor (spinType) {
      switch (spinType) {
        case 'e':
          return '#245abb'
        case 'H1':
          return '#bf6c32'
        case 'H':
          return 'rgb(200,200,255)'
        case 'BulkH': case 'HBulk':
          return 'rgb(140,140,255)'
        case 'D2': case 'H2':
          return 'rgb(255, 255, 160)'
        case 'C13':
          return 'rgb(80, 80, 80)'
        case 'N15':
          return 'rgb(16, 80, 80)'
        default:
          return 'rgb(40, 40, 40)'
      }
    },
    genSpinTraces () {
      let traces = []
      let trace = {
        x: [],
        y: [],
        z: [],
        text: [],
        textposition: 'top-right',
        mode: 'markers+text',
        type: 'scatter3d',
        marker: {
          color: 'rgb(217, 217, 217)',
          size: 8,
          symbol: 'circle',
          line: {
            color: 'rgb(204, 204, 204)',
            width: 1
          },
          opacity: 0.8
        }
      }
      let colors = []
      let sizes = []
      for (const spin of this.spins) {
        trace.x.push(parseFloat(spin.x))
        trace.y.push(parseFloat(spin.y))
        trace.z.push(parseFloat(spin.z))
        trace.text.push(`#${spin.id} · ${spin.spinType}`)
        if (spin.spinType === 'BulkH' || spin.spinType === 'HBulk') {
          sizes.push(40)
        } else {
          sizes.push(25)
        }
        colors.push(this.deriveSpinTypeColor(spin.spinType))
      }
      if (colors.length > 0) {
        trace.marker.color = colors
        trace.marker.size = sizes
        traces.push(trace)
      }

      return traces
    },
    genInteractionTraces () {
      let traces = []
      for (const interaction of this.interactions) {
        if (interaction.name === 'dipole' || interaction.name === 'hyperfine') {
          let trace = {
            x: [],
            y: [],
            z: [],
            mode: 'lines',
            type: 'scatter3d',
            opacity: 0.5,
            line: {
              width: 6,
              color: 'rgb(180, 180, 180)',
              dash: 'dashdot'
            }
          }
          const id1 = interaction.entries.id1
          const id2 = interaction.entries.id2
          const spin1 = this.spins.find(spin => spin.id === id1)
          const spin2 = this.spins.find(spin => spin.id === id2)
          if (!spin1 || !spin2) continue
          trace.x.push(spin1.x)
          trace.x.push(spin2.x)
          trace.y.push(spin1.y)
          trace.y.push(spin2.y)
          trace.z.push(spin1.z)
          trace.z.push(spin2.z)
          traces.push(trace)
        }
      }

      return traces
    },
    updateChartRanges () {
      let xmin = -1
      let xmax = 1
      let ymin = -1
      let ymax = 1
      let zmin = -1
      let zmax = 1
      for (const trace of this.chart.traces) {
        let xminTmp = Math.min(...trace.x) - 1
        let xmaxTmp = Math.max(...trace.x) + 1
        let yminTmp = Math.min(...trace.y) - 1
        let ymaxTmp = Math.max(...trace.y) + 1
        let zminTmp = Math.min(...trace.z) - 1
        let zmaxTmp = Math.max(...trace.z) + 1
        xmin = Math.min(xmin, xminTmp)
        xmax = Math.max(xmax, xmaxTmp)
        ymin = Math.min(ymin, yminTmp)
        ymax = Math.max(ymax, ymaxTmp)
        zmin = Math.min(zmin, zminTmp)
        zmax = Math.max(zmax, zmaxTmp)
      }
      const xLen = xmax - xmin
      const yLen = ymax - ymin
      const zLen = zmax - zmin
      // to maintain the same aspect ratio
      const chartLen = Math.max(xLen, yLen, zLen)
      const xmid = (xmax + xmin) / 2.0
      const ymid = (ymax + ymin) / 2.0
      const zmid = (zmax + zmin) / 2.0
      xmin = xmid - chartLen / 2.0
      xmax = xmid + chartLen / 2.0
      ymin = ymid - chartLen / 2.0
      ymax = ymid + chartLen / 2.0
      zmin = zmid - chartLen / 2.0
      zmax = zmid + chartLen / 2.0

      this.chart.layout.scene.xaxis.range = [xmin, xmax]
      this.chart.layout.scene.yaxis.range = [ymin, ymax]
      this.chart.layout.scene.zaxis.range = [zmin, zmax]
    },
    refreshPlot () {
      this.chart.traces = this.genSpinTraces().concat(this.genInteractionTraces())
      this.updateChartRanges()
      plotly.react(this.$refs.plot, this.chart.traces, this.chart.layout, { displaylogo: false, responsive: true })
    }
  },
  mounted () {
    this.refreshPlot()
  },
  activated () {
    this.$nextTick(() => {
      if (this.$refs.plot && this.$refs.plot.data) plotly.Plots.resize(this.$refs.plot)
    })
  },
  beforeUnmount () {
    if (this.$refs.plot) plotly.purge(this.$refs.plot)
  },
  watch: {
    interactions: {
      handler: 'refreshPlot',
      deep: true
    },
    spins: 'refreshPlot'
  }
}
</script>

<style scoped>
.plot-area {
  width: 100%;
  height: clamp(295px, 48vh, 405px);
}
</style>
