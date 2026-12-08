<template>
  <div>
    <p v-if="!sections.length" class="empty-note">Create a section in step 2 first, then add it here.</p>
    <p v-else-if="!sequence.length" class="empty-note">Nothing runs yet. Add the section(s) to run.</p>
    <ol v-if="sequence.length" class="sequence-list" aria-label="Sequence order">
      <li v-for="(name, index) in sequence" :key="`${index}-${name}`" class="sequence-step">
        <span class="step-index">{{ index + 1 }}</span>
        <span class="step-body">
          <strong>{{ name }}</strong>
          <small class="text-muted">{{ describe(name) }}</small>
        </span>
        <icon-button icon="fas fa-arrow-left" :label="`Move ${name} earlier`" :disabled="index === 0"
          @click="moveInSequence({ from: index, to: index - 1 })"/>
        <icon-button icon="fas fa-arrow-right" :label="`Move ${name} later`" :disabled="index === sequence.length - 1"
          @click="moveInSequence({ from: index, to: index + 1 })"/>
        <icon-button icon="fas fa-times" danger :label="`Remove ${name} from the sequence`"
          @click="removeFromSequenceAt(index)"/>
      </li>
    </ol>
    <div v-if="sections.length" class="sequence-add">
      <select v-model="toAdd" aria-label="Add a section to the sequence" @change="add">
        <option value="">Add section to the sequence…</option>
        <option v-for="section in sections" :key="section.name" :value="section.name">
          {{ section.name }} ({{ section.type }})
        </option>
      </select>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'vuex'
import IconButton from '../common/IconButton.vue'
import { formatDuration, sectionDuration } from './usage.js'

export default {
  name: 'sequence-panel',
  components: {
    IconButton
  },
  data () {
    return {
      toAdd: ''
    }
  },
  computed: {
    ...mapState('pulseseq', ['sequence', 'sections', 'increment'])
  },
  methods: {
    ...mapActions('pulseseq', ['addSectionToSequence', 'removeFromSequenceAt', 'moveInSequence']),
    describe (name) {
      const section = this.sections.find(s => s.name === name)
      if (!section) return 'missing section'
      return `${section.type}, ${formatDuration(sectionDuration(this.sections, name, Number(this.increment)))}`
    },
    add () {
      if (this.toAdd) this.addSectionToSequence(this.toAdd)
      this.toAdd = ''
    }
  }
}
</script>
