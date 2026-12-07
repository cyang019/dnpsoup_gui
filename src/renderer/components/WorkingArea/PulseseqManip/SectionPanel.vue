<template>
  <div id="section-panel" class="d-flex flex-wrap align-items-start">
    <div v-for="section in sections" :key="section.name"
      class="d-flex m-0 p-0"
    >
      <section-brief
        :section="section"
      ></section-brief>
    </div>
    <add-section></add-section>
  </div>
</template>

<script>
import AddSection from './SectionPanel/AddSection.vue'
import SectionBrief from './SectionPanel/SectionBrief.vue'
import { mapState } from 'vuex'

export default {
  name: 'section-panel',
  components: {
    AddSection,
    SectionBrief
  },
  computed: {
    ...mapState('pulseseq', ['sections'])
  }
}
</script>

<style scoped>
#section-panel {
  gap: .45rem;
}
</style>
