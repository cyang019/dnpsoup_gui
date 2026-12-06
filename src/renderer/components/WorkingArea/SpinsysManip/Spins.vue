<template>
  <div id='spins'>
    <div v-if="spins && spins.length > 0">
      <div class='d-flex flex-wrap'>
        <spin-brief
          v-for="spin in spins"
          :key="spin.id"
          v-bind:spin="spin" 
        ></spin-brief>
      </div>
    </div>
    <div v-else>
      <small class="text-muted">No spins yet.</small>
    </div>
  </div>
</template>

<script>
import { mapState } from 'vuex'
import SpinBrief from './SpinBrief.vue'

export default {
  name: 'spins',
  components: {
    SpinBrief
  },
  computed: {
    ...mapState('spinsys', ['spins'])
  }
}
</script>

<style scoped>
  #spins {
    margin-top: .65rem;
  }
</style>
