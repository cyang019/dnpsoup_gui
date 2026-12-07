<template>
  <btn-add-vertical v-if="!adding" label="Add Component" @click="adding=true"/>
  <div v-else>
    <edit-emr
      :emr="defaultEmr"
      :emrIndex="0"
      :purpose="'add'"
      v-on:edit-emr-finish="adding=false"
    >
    </edit-emr>
  </div>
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
        channels: []
      }
    }
  }
}
</script>

<style scoped>

</style>
