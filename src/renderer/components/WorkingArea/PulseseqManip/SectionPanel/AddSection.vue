<template>
  <btn-add-vertical v-if="!adding" label="Add section" @click="adding = true"/>
  <edit-section v-else
    :section="defaultSection"
    :purpose="'add'"
    @add-section-finish="adding = false"
  />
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
        size: 1,
        names: [],
        params: {}
      }
    }
  }
}
</script>
