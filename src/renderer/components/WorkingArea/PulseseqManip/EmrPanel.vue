<template>
  <div class="item-list">
    <emr-brief
      v-for="(emr, index) in emrs"
      :key="emr.name"
      :emr="emr"
      :emrIndex="index"
    />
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
