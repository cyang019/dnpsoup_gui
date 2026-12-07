<template>
  <div class="d-flex flex-wrap align-items-start component-list">
    <emr-brief
      v-for="(emr, index) in emrs"
      :key="index"
      :emr="emr"
      :emrIndex="index"
    >
    </emr-brief>
    <add-emr/>
  </div>
</template>

<script>
import { mapState } from 'vuex'
import AddEmr from './EmrPanel/AddEmr.vue'
import EmrBrief from './EmrPanel/EmrBrief.vue'

export default {
  name: 'emr-panel',
  components: {
    AddEmr,
    EmrBrief
  },
  computed: {
    ...mapState('pulseseq', ['emrs'])
  }
}
</script>

<style scoped>
.component-list { gap: .45rem; }
</style>
