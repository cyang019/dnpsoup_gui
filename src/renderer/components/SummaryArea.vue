<template>
  <aside class="workspace-summary" aria-labelledby="configuration-title">
    <header class="summary-header">
      <h2 id="configuration-title">Configuration</h2>
    </header>
    <spinsys-summary/>
    <pulseseq-summary/>
    <settings-summary/>
  </aside>
</template>

<script>
import SpinsysSummary from './SummaryArea/SpinsysSummary.vue'
import PulseseqSummary from './SummaryArea/PulseseqSummary.vue'
import SettingsSummary from './SummaryArea/SettingsSummary.vue'

export default {
  name: 'summary-area',
  components: {
    SpinsysSummary,
    PulseseqSummary,
    SettingsSummary
  }
}
</script>

<style>
.workspace-summary {
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: 0 2px 8px rgb(33 61 73 / 4%);
}

.workspace-summary .summary-header {
  padding: .85rem 1rem;
  border-radius: var(--radius) var(--radius) 0 0;
  background: var(--surface-subtle);
}

.workspace-summary :is(h2, h3) {
  margin: 0;
  font-weight: 680;
}

.workspace-summary h2 { font-size: 1rem; }
.workspace-summary h3 { font-size: .88rem; }

.workspace-summary .summary-section {
  padding: .8rem 1rem;
  border-top: 1px solid var(--border);
}

.workspace-summary .summary-fields {
  display: grid;
  gap: .25rem;
  margin: .45rem 0 0;
  font-size: .82rem;
}

.workspace-summary .summary-fields > div {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: .45rem;
  align-items: baseline;
}

.workspace-summary dt {
  color: var(--muted);
  font-weight: 500;
}

.workspace-summary dd {
  margin: 0;
  color: var(--text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
  text-align: right;
}

.workspace-summary .summary-description {
  margin: .4rem 0 0;
  color: var(--muted);
  font-size: .82rem;
  overflow-wrap: anywhere;
}

@media (min-width: 821px) and (min-height: 650px) {
  .workspace-summary {
    position: sticky;
    top: 16px;
  }
}
</style>
