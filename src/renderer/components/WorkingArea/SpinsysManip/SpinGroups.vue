<template>
  <section class="editor-card spin-groups-card">
    <h2>Spin groups</h2>
    <div class="d-flex flex-wrap align-items-center">
      <div v-for="(spinIds, index) in spinGroups" :key="index">
        <spin-group 
          v-bind:spin-ids="spinIds"
          v-bind:idx="index"
        />
      </div>
      <add-spin-group v-if="spins.length"/>
      <small v-else class="text-muted">Add spins to create a group.</small>
    </div>
  </section>
</template>

<script>
import { mapState } from 'vuex'
import AddSpinGroup from './SpinGroupsManip/AddSpinGroup.vue'
import SpinGroup from './SpinGroupsManip/SpinGroup.vue'

export default {
  name: 'spin-groups',
  components: {
    AddSpinGroup,
    SpinGroup
  },
  computed: {
    ...mapState('spinsys', ['spinGroups', 'spins'])
  }
}
</script>

<style scoped>
.spin-groups-card { padding: .85rem; }
.spin-groups-card h2 { margin: 0 0 .6rem; font-size: .95rem; }

</style>
