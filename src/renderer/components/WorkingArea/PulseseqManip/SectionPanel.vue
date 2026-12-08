<template>
  <div>
    <p v-if="!emrs.length" class="empty-note">
      Pulse and Chirp sections need a radiation component from step 1. Delay sections don't.
    </p>
    <div id="section-panel" class="item-list">
      <section-brief
        v-for="section in sections"
        :key="section.name"
        :section="section"
      />
      <add-section/>
    </div>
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
    ...mapState('pulseseq', ['sections', 'emrs'])
  }
}
</script>
