<template>
  <btn-add-vertical v-if="!adding" label="Add component" @click="adding = true"/>
  <edit-emr v-else
    :emr="defaultEmr"
    :emrIndex="0"
    :purpose="'add'"
    @edit-emr-finish="adding = false"
  />
</template>

<script>
import BtnAddVertical from '../../common/BtnAddVertical.vue'
import EditEmr from './EditEmr.vue'

export default {
  name: 'add-emr',
  components: {
    BtnAddVertical,
    EditEmr
  },
  data () {
    return {
      adding: false,
      defaultEmr: {
        name: '',
        channels: [{ spinType: 'e', frequency: 0.0, phase: 0.0, offset: 0.0 }]
      }
    }
  }
}
</script>
