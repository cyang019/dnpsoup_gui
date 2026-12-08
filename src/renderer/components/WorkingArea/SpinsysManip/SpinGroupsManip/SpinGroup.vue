<template>
  <div class="card card-body m-1 p-1 d-flex flex-column">
    <div v-for="(spinId, index) in spinIds" :key="index"
      class="badge badge-secondary mb-1"
    >
      <span>[{{spinId}}]</span> {{getSpinType(spinId)}}
    </div>
    <div class="d-flex flex-row-reverse">
      <icon-button icon="far fa-trash-alt" danger :label="`Delete spin group ${idx + 1}`"
        @click="removeSpinGroup(idx)"/>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'vuex'
import IconButton from '../../common/IconButton.vue'

export default {
  name: 'spin-group',
  props: ['spinIds', 'idx'],
  components: {
    IconButton
  },
  computed: {
    ...mapState('spinsys', ['spins'])
  },
  methods: {
    ...mapActions('spinsys', ['removeSpinGroup']),
    getSpinType (spinId) {
      const spin = this.spins.find(spin => spin.id === spinId)
      return spin.spinType
    }
  }
}
</script>

<style scoped>

</style>