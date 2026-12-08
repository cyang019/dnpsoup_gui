<template>
  <div id="home">
    <control-area @result-ready="latestResult = $event" @run-active="runActive = $event">
      <div ref="workspace" class="workspace-scroll">
        <div id="parameters" class="workspace-grid">
          <main class="workspace-editor">
            <working-area :latest-result="latestResult" :locked="runActive" @panel-change="scrollToPanel"/>
          </main>
          <summary-area/>
        </div>
      </div>
    </control-area>
  </div>
</template>

<script>
import WorkingArea from './WorkingArea.vue'
import SummaryArea from './SummaryArea.vue'
import ControlArea from './ControlArea.vue'

export default {
  name: 'main-page',
  data () {
    return { latestResult: '', runActive: false }
  },
  components: {
    WorkingArea,
    SummaryArea,
    ControlArea
  },
  methods: {
    scrollToPanel () {
      if (this.$refs.workspace) this.$refs.workspace.scrollTop = 0
    }
  }
}
</script>

<style scoped>
#home {
  min-width: 0;
}

.workspace-scroll {
  min-height: 0;
  overflow: auto;
  scrollbar-gutter: stable;
}

.workspace-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(220px, 255px);
  align-items: start;
  gap: 18px;
  max-width: 1536px;
  margin: 0 auto;
  padding: 20px clamp(12px, 2.15vw, 30px) 28px;
}

.workspace-editor {
  min-width: 0;
}

@media (max-width: 820px) {
  .workspace-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    padding-top: 12px;
  }
}
</style>
