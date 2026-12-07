<template>
  <div id="spinsys-panel" class="spinsys-layout">
    <div class="spinsys-editor">
      <section class="editor-card spin-section">
        <h2>Spins</h2>
        <add-spin/>
        <spins/>
      </section>
      <section class="editor-card spin-section">
        <h2>Interactions</h2>
        <add-interaction/>
        <interactions/>
      </section>
      <spin-groups/>
    </div>
    <section class="editor-card geometry-card" aria-labelledby="geometry-title">
      <header class="geometry-header">
        <h2 id="geometry-title">Spin geometry</h2>
        <small class="text-muted">Position (Å)</small>
      </header>
      <spinsys-canvas v-if="spins.length"/>
      <p v-else class="geometry-empty">Add a spin to view its position.</p>
    </section>
  </div>
</template>

<script>
import { mapState } from 'vuex'
import SpinsysCanvas from './SpinsysManip/SpinsysCanvas.vue'
import AddSpin from './SpinsysManip/AddSpin.vue'
import AddInteraction from './SpinsysManip/AddInteraction.vue'
import Spins from './SpinsysManip/Spins.vue'
import Interactions from './SpinsysManip/Interactions.vue'
import SpinGroups from './SpinsysManip/SpinGroups.vue'

export default {
  name: 'spinsys-panel',
  computed: {
    ...mapState('spinsys', ['spins'])
  },
  components: {
    SpinsysCanvas,
    AddSpin,
    AddInteraction,
    Spins,
    Interactions,
    SpinGroups
  }
}
</script>

<style scoped>
.spinsys-layout,
.spinsys-editor {
  display: grid;
  align-items: start;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr);
}

.spin-section {
  padding: .85rem;
}

.spin-section h2,
.geometry-card h2 {
  margin: 0 0 .6rem;
  font-size: .95rem;
}

.geometry-card {
  overflow: hidden;
}

.geometry-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: .7rem;
  padding: .85rem;
  border-bottom: 1px solid var(--border);
}

.geometry-card h2 {
  margin: 0;
}

.geometry-empty {
  display: grid;
  place-items: center;
  min-height: 270px;
  margin: 0;
  padding: 1rem;
  background: var(--surface-subtle);
  color: var(--muted);
  text-align: center;
}

@media (min-width: 1120px) {
  .spinsys-layout {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  }
}
</style>
