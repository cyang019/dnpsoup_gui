<template>
  <div id='interactions'>
    <div v-if="interactions && interactions.length > 0">
      <div class='d-flex flex-wrap'>
        <interaction-brief
          v-for="interaction in interactions"
          :key="interaction.id"
          v-bind:interaction="interaction" 
        >
        </interaction-brief>
      </div>
    </div>
    <div v-else>
      <small class="text-muted">No interactions yet.</small>
    </div>
  </div>
</template>

<script>
import { mapState } from 'vuex'
import InteractionBrief from './InteractionBrief.vue'

export default {
  name: 'interactions',
  components: {
    InteractionBrief
  },
  computed: {
    ...mapState('spinsys', ['interactions'])
  }
}
</script>

<style scoped>
#interactions {
  margin-top: .65rem;
}
</style>
