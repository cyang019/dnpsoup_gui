<template>
  <form class="item-form section-form" @submit.prevent="okClicked">
    <p class="form-title">{{ purpose === 'add' ? 'New section' : `Edit ${section.name}` }}</p>
    <label class="form-row">
      <span>Name</span>
      <input type="text" v-model.trim="tempSection.name" placeholder="e.g. p1">
    </label>
    <small v-if="nameError" class="text-danger" role="alert">{{ nameError }}</small>

    <label class="form-row">
      <span>Type</span>
      <select v-model="tempType" @change="typeChanged">
        <option v-for="option in sectionOptions" :key="option" :value="option">{{ option }}</option>
      </select>
    </label>
    <p class="type-help">{{ typeHelp[tempType] }}</p>

    <template v-if="usesComponent">
      <label class="form-row">
        <span>Component</span>
        <select v-model="component">
          <option value="" disabled>Choose…</option>
          <option v-for="emr in emrs" :key="emr.name" :value="emr.name">{{ emr.name }}</option>
        </select>
      </label>
      <p v-if="!emrs.length" class="text-muted">Add a radiation component in step 1 first.</p>
    </template>

    <template v-if="tempType === 'Section'">
      <div class="form-row members-row">
        <span>Runs, in order</span>
        <div class="member-editor">
          <span v-for="(name, index) in tempSection.names" :key="index" class="member-chip editable">
            {{ name }}
            <button type="button" class="chip-remove" :aria-label="`Remove ${name} (position ${index + 1})`"
              :title="`Remove ${name}`" @click="tempSection.names.splice(index, 1)">
              <i class="fas fa-times" aria-hidden="true"></i>
            </button>
          </span>
          <select v-model="memberToAdd" aria-label="Add a section to run" @change="addMember">
            <option value="">{{ memberCandidates.length ? 'Add section…' : 'No sections to add' }}</option>
            <option v-for="name in memberCandidates" :key="name" :value="name">{{ name }}</option>
          </select>
        </div>
      </div>
    </template>
    <small v-if="memberError" class="text-danger" role="alert">{{ memberError }}</small>

    <label class="form-row">
      <span>{{ tempType === 'Section' ? 'Repeats' : 'Length (steps)' }}</span>
      <input type="number" min="1" step="1" v-model.number="tempSection.size">
      <small v-if="tempType !== 'Section'" class="text-muted">× {{ incrementLabel }} = {{ lengthLabel }}</small>
    </label>
    <small v-if="sizeError" class="text-danger" role="alert">{{ sizeError }}</small>

    <label v-if="tempType === 'Chirp'" class="form-row">
      <span>Sweep span (Hz)</span>
      <input type="number" step="any" v-model.number="tempSection.span">
      <small class="text-muted">{{ spanLabel }}, on the electron</small>
    </label>

    <template v-if="tempType === 'Section'">
      <label class="check-row">
        <input type="checkbox" v-model="tempSection.phase0.reset">
        Start each pass at a random phase
      </label>
      <label v-if="tempSection.phase0.reset" class="form-row">
        <span>Random seed</span>
        <input type="number" step="1" v-model.number="tempSection.phase0.seed">
      </label>
    </template>

    <div class="form-actions">
      <button type="button" class="btn btn-sm btn-outline-secondary" @click="cancelClicked">Cancel</button>
      <button type="submit" class="btn btn-sm btn-primary">{{ purpose === 'add' ? 'Add section' : 'Save' }}</button>
    </div>
  </form>
</template>

<script>
import { mapState, mapActions } from 'vuex'
import { formatDuration, formatHz, sectionReaches } from '../usage.js'

const usesComponent = type => type === 'Pulse' || type === 'Chirp'

export default {
  name: 'edit-section',
  props: ['section', 'purpose'],
  emits: ['edit-section-finish', 'add-section-finish'],
  data () {
    const tempSection = this.copySection()
    let tempType = this.section.type
    if (this.purpose === 'add' && this.$store.state.pulseseq.emrs.length) {
      tempType = 'Pulse'
    }
    return {
      nameError: '',
      sizeError: '',
      memberError: '',
      memberToAdd: '',
      tempType,
      tempSection,
      typeHelp: {
        Delay: 'No irradiation: the spins evolve freely for its length.',
        Pulse: 'Applies one radiation component, unchanged, for its length.',
        Chirp: 'Applies one component while sweeping its frequency across the span.',
        Section: 'Runs other sections in order, and repeats them.'
      }
    }
  },
  computed: {
    ...mapState('pulseseq', ['sectionOptions', 'emrs', 'sections', 'increment']),
    usesComponent () {
      return usesComponent(this.tempType)
    },
    component: {
      get () {
        return this.tempSection.names[0] || ''
      },
      set (name) {
        this.tempSection.names = [name]
      }
    },
    // Sections this one may run: not itself, and none that already runs it.
    memberCandidates () {
      const self = this.purpose === 'edit' ? this.section.name : this.tempSection.name
      return this.sections
        .map(section => section.name)
        .filter(name => !self || !sectionReaches(this.sections, name, self))
    },
    incrementLabel () {
      return formatDuration(Number(this.increment))
    },
    lengthLabel () {
      return formatDuration(Number(this.tempSection.size) * Number(this.increment))
    },
    spanLabel () {
      return formatHz(this.tempSection.span)
    }
  },
  methods: {
    ...mapActions('pulseseq', ['updateSection', 'addSection']),

    copySection () {
      const tempSection = {
        name: this.section.name,
        size: parseInt(this.section.size),
        names: [...(this.section.names || [])],
        span: 0,
        spinType: 'e',
        phase0: { reset: false, seed: 0 },
        params: { ...this.section.params }
      }
      if (this.section.type === 'Chirp') {
        tempSection.span = parseFloat(this.section.span)
        tempSection.spinType = this.section.spinType || 'e'
      }
      if (this.section.type === 'Section') {
        tempSection.phase0 = { ...tempSection.phase0, ...this.section.phase0 }
      }
      return tempSection
    },
    typeChanged () {
      const keep = this.tempSection.names.length &&
        usesComponent(this.tempType) && this.emrs.some(emr => emr.name === this.tempSection.names[0])
      if (!keep) this.tempSection.names = []
      this.memberError = ''
    },
    addMember () {
      if (this.memberToAdd) this.tempSection.names.push(this.memberToAdd)
      this.memberToAdd = ''
    },
    validateResults () {
      this.nameError = ''
      this.sizeError = ''
      this.memberError = ''
      const name = this.tempSection.name
      if (!name) {
        this.nameError = 'Give the section a name.'
      } else if ((this.purpose === 'add' || name !== this.section.name) &&
        this.sections.some(section => section.name === name)) {
        this.nameError = `A section named ${name} already exists.`
      }
      const size = this.tempSection.size
      if (!Number.isInteger(size) || size <= 0) {
        this.sizeError = this.tempType === 'Section'
          ? 'Repeats must be a whole number, at least 1.'
          : 'Length must be a whole number of steps, at least 1.'
      }
      if (this.usesComponent && !this.tempSection.names.length) {
        this.memberError = `Choose the component this ${this.tempType.toLowerCase()} applies.`
      } else if (this.tempType === 'Section' && !this.tempSection.names.length) {
        this.memberError = 'Add at least one section for it to run.'
      }
      return !this.nameError && !this.sizeError && !this.memberError
    },
    okClicked () {
      if (!this.validateResults()) return

      const committedSection = {
        name: this.tempSection.name,
        size: parseInt(this.tempSection.size),
        type: this.tempType,
        names: [],
        params: { ...this.tempSection.params }
      }
      switch (committedSection.type) {
        case 'Section':
          committedSection.names = [...this.tempSection.names]
          committedSection.phase0 = { ...this.tempSection.phase0 }
          break
        case 'Pulse':
          committedSection.names = [...this.tempSection.names]
          break
        case 'Chirp':
          committedSection.names = [...this.tempSection.names]
          committedSection.span = parseFloat(this.tempSection.span)
          committedSection.spinType = this.tempSection.spinType || 'e'
          break
      }

      if (this.purpose === 'edit') {
        committedSection.previousName = this.section.name
        this.updateSection(committedSection)
        this.$emit('edit-section-finish', true)
      } else {
        this.addSection(committedSection)
        this.$emit('add-section-finish', true)
      }
    },
    cancelClicked () {
      this.$emit(this.purpose === 'edit' ? 'edit-section-finish' : 'add-section-finish', false)
    }
  }
}
</script>
