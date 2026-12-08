<template>
  <form class="item-form" @submit.prevent="okClicked">
    <p class="form-title">{{ purpose === 'add' ? 'New radiation component' : `Edit ${emr.name}` }}</p>
    <label class="form-row">
      <span>Name</span>
      <input type="text" v-model.trim="tempEmr.name" placeholder="e.g. mw">
    </label>
    <small v-if="nameError" class="text-danger" role="alert">{{ nameError }}</small>

    <fieldset class="channel-fields">
      <legend>Channels</legend>
      <p v-if="!tempEmr.channels.length" class="text-muted">
        Add a channel for each spin type the field acts on.
      </p>
      <div v-for="(channel, index) in tempEmr.channels" :key="index" class="channel-row">
        <label>
          <span>Spin</span>
          <select v-model="channel.spinType">
            <option v-for="option in channelOptions" :key="option" :value="option">{{ option }}</option>
          </select>
        </label>
        <label>
          <span>γB₁ (Hz)</span>
          <input type="number" step="any" min="0" v-model.number="channel.frequency">
        </label>
        <label>
          <span>Phase (°)</span>
          <input type="number" step="any" v-model.number="channel.phase">
        </label>
        <icon-button icon="fas fa-times" danger :label="`Remove ${channel.spinType} channel`"
          @click="tempEmr.channels.splice(index, 1)"/>
      </div>
      <small v-if="channelError" class="text-danger" role="alert">{{ channelError }}</small>
      <button type="button" class="btn btn-sm btn-outline-secondary" @click="addChannel">
        <i class="fas fa-plus" aria-hidden="true"></i> Add channel
      </button>
    </fieldset>

    <div class="form-actions">
      <button type="button" class="btn btn-sm btn-outline-secondary" @click="cancelClicked">Cancel</button>
      <button type="submit" class="btn btn-sm btn-primary">{{ purpose === 'add' ? 'Add component' : 'Save' }}</button>
    </div>
  </form>
</template>

<script>
import { mapState, mapActions } from 'vuex'
import IconButton from '../../common/IconButton.vue'

export default {
  name: 'edit-emr',
  props: ['purpose', 'emr', 'emrIndex'],
  emits: ['edit-emr-finish'],
  components: {
    IconButton
  },
  computed: {
    ...mapState('pulseseq', ['channelOptions', 'emrs'])
  },
  data () {
    return {
      nameError: '',
      channelError: '',
      tempEmr: {
        name: this.emr.name,
        channels: this.emr.channels.map(channel => ({ offset: 0.0, ...channel }))
      }
    }
  },
  methods: {
    ...mapActions('pulseseq', ['updateEmr']),
    addChannel () {
      const used = this.tempEmr.channels.map(channel => channel.spinType)
      const spinType = this.channelOptions.find(option => !used.includes(option)) || this.channelOptions[0]
      this.tempEmr.channels.push({ spinType, frequency: 0.0, phase: 0.0, offset: 0.0 })
    },
    okClicked () {
      if (!this.validate()) return
      this.updateEmr({
        name: this.tempEmr.name,
        channels: this.tempEmr.channels.map(channel => ({
          ...channel,
          frequency: Number(channel.frequency),
          phase: Number(channel.phase)
        })),
        edit: this.purpose,
        index: parseInt(this.emrIndex)
      })
      this.$emit('edit-emr-finish', true)
    },
    cancelClicked () {
      this.$emit('edit-emr-finish', false)
    },
    validate () {
      this.nameError = ''
      this.channelError = ''
      if (!this.tempEmr.name) {
        this.nameError = 'Give the component a name.'
      } else if ((this.purpose === 'add' || this.tempEmr.name !== this.emr.name) &&
        this.emrs.some(emr => emr.name === this.tempEmr.name)) {
        this.nameError = `A component named ${this.tempEmr.name} already exists.`
      }
      const channels = this.tempEmr.channels
      if (channels.some(channel => !Number.isFinite(Number(channel.frequency)) || channel.frequency === '' ||
        !Number.isFinite(Number(channel.phase)) || channel.phase === '')) {
        this.channelError = 'Every channel needs a γB₁ and a phase.'
      } else if (channels.some(channel => Number(channel.frequency) < 0)) {
        this.channelError = 'γB₁ can\'t be negative.'
      } else if (new Set(channels.map(channel => channel.spinType)).size < channels.length) {
        this.channelError = 'Use one channel per spin type.'
      }
      return !this.nameError && !this.channelError
    }
  }
}
</script>
