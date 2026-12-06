<template>
  <btn-add-vertical v-if="!adding" label="Add to Sequence" :disabled="!sections.length" @click="adding=true"/>
  <div v-else class="d-flex flex-row">
    <select 
      class="dropdown-toggle mr-2"
      v-model="tempName"
      @change="addSection()"
    >
      <option 
        class="btn btn-secondary dropdown-toggle" 
        type="button" 
        id="select-section-name"
        value=''
      >
        - Section -
      </option>
      <option v-for="section in sections" :key="section.name"
        class="dropdown-item" type="button"
        :value="section.name"
      >
        {{section.name}}
      </option>
    </select>
    <div>
      <button type="button" class="btn btn-sm btn-outline-secondary" @click="adding=false">Cancel</button>
    </div>
  </div>
</template>

<script>
import BtnAddVertical from '../../common/BtnAddVertical.vue'
import { mapState, mapActions } from 'vuex'

export default {
  name: 'add-sub-sequence',
  components: {
    BtnAddVertical
  },
  computed: {
    ...mapState('pulseseq', ['sections'])
  },
  data () {
    return {
      adding: false,
      tempName: ''
    }
  },
  methods: {
    ...mapActions('pulseseq', ['addSectionToSequence']),

    addSection () {
      this.addSectionToSequence(this.tempName.slice(0, this.tempName.length))
      this.adding = false
      this.tempName = ''
    }
  }
}
</script>
