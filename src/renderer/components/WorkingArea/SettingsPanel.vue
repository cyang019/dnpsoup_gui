<template>
  <div id="settings-panel">
    <task-settings class="task-settings-card"/>
    <hardware-settings/>
    <sample-settings/>
  </div>
</template>

<script>
import SampleSettings from './SettingsManip/SampleSettings.vue'
import HardwareSettings from './SettingsManip/HardwareSettings.vue'
import TaskSettings from './SettingsManip/TaskSettings.vue'

export default {
  name: 'settings-panel',
  components: {
    SampleSettings,
    HardwareSettings,
    TaskSettings
  }
}
</script>

<style scoped>
#settings-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 12px;
}

@media (min-width: 1160px) {
  #settings-panel {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .task-settings-card {
    grid-column: 1 / -1;
  }
}
</style>
