<template>
  <div v-if="!editing" class="item-card section-card" :class="`type-${section.type.toLowerCase()}`">
    <div class="item-head">
      <strong class="item-name">{{ section.name }}</strong>
      <span class="type-tag">{{ section.type }}</span>
      <icon-button icon="fas fa-pen" :label="`Edit section ${section.name}`" @click="editing = true"/>
      <icon-button icon="far fa-trash-alt" danger :blocked="parents.length > 0"
        :label="parents.length ? `Can't delete ${section.name}: part of ${parentList}` : `Delete section ${section.name}`"
        @click="deleteClicked"/>
    </div>
    <p class="section-length">
      <template v-if="isSection">Repeats {{ section.size }}× · {{ duration }}</template>
      <template v-else>{{ duration }} <span class="text-muted">({{ section.size }} steps)</span></template>
    </p>
    <p v-if="section.type === 'Pulse' || section.type === 'Chirp'" class="members">
      Applies <span class="member-chip">{{ section.names[0] || 'nothing' }}</span>
      <template v-if="section.type === 'Chirp'">, swept over {{ chirpSpan }}</template>
    </p>
    <p v-else-if="isSection" class="members">
      Runs
      <template v-for="(name, index) in section.names" :key="index">
        <i v-if="index" class="fas fa-angle-right member-sep" aria-label="then"></i>
        <span class="member-chip">{{ name }}</span>
      </template>
    </p>
    <p v-if="isSection && section.phase0 && section.phase0.reset" class="text-muted">
      Random phase each pass (seed {{ section.phase0.seed }})
    </p>
    <p class="usage" :class="{ unused: !usedIn.length }">
      <template v-if="usedIn.length">In {{ usedInList }}</template>
      <template v-else>Not in the sequence or any section</template>
    </p>
    <p v-if="message" class="item-message" role="alert">{{ message }}</p>
  </div>
  <edit-section v-else
    :section="section"
    :purpose="'edit'"
    @edit-section-finish="editing = false"
  />
</template>

<script>
import { mapActions, mapState } from 'vuex'
import EditSection from './EditSection.vue'
import IconButton from '../../common/IconButton.vue'
import { formatDuration, formatHz, listNames, sectionDuration, sectionsContaining } from '../usage.js'

export default {
  name: 'section-brief',
  components: {
    EditSection,
    IconButton
  },
  props: ['section'],
  data () {
    return {
      editing: false,
      message: ''
    }
  },
  computed: {
    ...mapState('pulseseq', ['sections', 'sequence', 'increment']),
    isSection () {
      return this.section.type === 'Section'
    },
    duration () {
      return formatDuration(sectionDuration(this.sections, this.section.name, Number(this.increment)))
    },
    chirpSpan () {
      return formatHz(this.section.span)
    },
    parents () {
      return sectionsContaining(this.sections, this.section.name)
    },
    parentList () {
      return listNames(this.parents)
    },
    inSequence () {
      return this.sequence.includes(this.section.name)
    },
    usedIn () {
      return this.inSequence ? ['the sequence', ...this.parents] : this.parents
    },
    usedInList () {
      return listNames(this.usedIn)
    }
  },
  watch: {
    parents () {
      this.message = ''
    }
  },
  methods: {
    ...mapActions('pulseseq', ['deleteSectionByName']),
    async deleteClicked () {
      if (this.parents.length) {
        this.message = `${this.section.name} is part of ${this.parentList}. Remove it from ` +
          `${this.parents.length > 1 ? 'those sections' : 'that section'} first.`
        return
      }
      if (this.inSequence &&
        !window.confirm(`Delete section ${this.section.name}? It will also be removed from the sequence.`)) {
        return
      }
      await this.deleteSectionByName(this.section.name)
    }
  }
}
</script>
