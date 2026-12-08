<template>
  <div>
    <button v-if="!adding" type="button" class="btn btn-outline-secondary btn-sm" @click="adding=true">
      <i class="fas fa-plus" aria-hidden="true"></i> Add Group
    </button>
    <div v-else class="d-flex flex-wrap mt-1">
      <div v-for="(spin, index) in spins" :key="index">
        <check-box-spin-id
          v-bind:spinId="spin.id"
          v-on:spin-chosen-for-group="addSpin($event)"
          v-on:spin-unselect-for-group="removeSpin($event)"
        />
      </div>
      <button type="button" class="btn btn-sm btn-outline-secondary mr-1" @click="adding=false">Cancel</button>
      <button type="button" class="btn btn-sm btn-primary" @click="okClicked">Add group</button>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'vuex'
import CheckBoxSpinId from './CheckboxSpinId.vue'

export default {
  name: 'add-spin-group',
  components: {
    CheckBoxSpinId
  },
  data () {
    return {
      adding: false,
      chosenSpinIds: []
    }
  },
  computed: {
    ...mapState('spinsys', ['spins'])
  },
  methods: {
    ...mapActions('spinsys', ['addSpinGroup']),
    okClicked () {
      if (this.chosenSpinIds.length > 0) {
        this.addSpinGroup(this.chosenSpinIds)
        this.chosenSpinIds = []
      }
      this.adding = false
    },
    addSpin (spinId) {
      this.chosenSpinIds.push(spinId)
    },
    removeSpin (spinId) {
      var index = this.chosenSpinIds.indexOf(spinId)
      if (index === -1) {
        return
      }
      this.chosenSpinIds.splice(index, 1)
    }
  }
}
</script>

<style scoped>

</style>
