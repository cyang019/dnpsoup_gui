<template>
  <btn-add-vertical v-if="!adding" label="Add Section" @click="adding=true"/>
  <div v-else id='add-section' class="d-flex">
    <edit-section 
      v-bind:section="defaultSection"
      v-bind:purpose="'add'"
      v-on:add-section-finish="adding=false"
    >
    </edit-section>
  </div>
</template>

<script>
import EditSection from './EditSection.vue'
import BtnAddVertical from '../../common/BtnAddVertical.vue'

export default {
  name: 'add-section',
  components: {
    EditSection,
    BtnAddVertical
  },
  data () {
    return {
      adding: false,
      defaultSection: {
        name: '',
        type: 'Delay',
        size: 0,
        names: [],
        params: {}
      }
    }
  }
}
</script>

<style scoped>

</style>
