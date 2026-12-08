<template>
  <div class="card">
    <div class="card-header">
      <span>Hardware settings</span>
    </div>
    <div class="card-body">
      <div class="d-flex flex-column">
        <div class="d-flex flex-wrap">
          <button v-for="magnet in refMagnets" 
            :key="magnet.name"
            @click="setFieldFreq(magnet.field, magnet.freq)"
            class="badge badge-light mr-1 badge-default-btn"
          >
            {{magnet.name}}
          </button>
        </div>
        <div class="d-flex flex-column mt-1">
          <input-sync-state
            :name="'Magnetic Field (T)'"
            :stateValue="stateB0"
            v-on:input-sync-state-ok-clicked="setMagneticField"
          />
          <small class="ml-2 p text-info">
            <span>Proton frequency {{ fieldHFreq }} MHz (zero chemical shift)</span>
          </small>
          <small class="ml-2 p text-info">
            <span>Electron frequency {{ fieldEFreq }} GHz (isotropic g in vacuum)</span>
          </small>
        </div>
        <input-sync-state
          :name="'Gyrotron Frequency (GHz)'"
          :stateValue="stateGyrotronFrequency / 1.0e9"
          v-on:input-sync-state-ok-clicked="setGyrotronFrequencyState"
          class="mb-1"
        />

        <div class="card">
          <div class="card-body">
            <div class="card-title">
              Probe
            </div>
            <div class="d-flex flex-column">
              <input-sync-state
                :name="'MAS Frequency (Hz)'"
                :stateValue="stateProbeMas"
                v-on:input-sync-state-ok-clicked="setMas"
              >
              </input-sync-state>
              <input-sync-state
                :name="'Increment (ns)'"
                :stateValue="stateProbeMasIncrement * 1.0e9"
                v-on:input-sync-state-ok-clicked="setIncrementState"
              >
              </input-sync-state>
              <input-sync-state
                :name="'Temperature (K)'"
                :stateValue="stateProbeTemperature"
                v-on:input-sync-state-ok-clicked="setTemperature"
              >
              </input-sync-state>
              <div v-if="editAcq" class="d-flex flex-row mb-1"
                @keyup.enter="editAcqOkClicked"
                @keyup.esc="editAcqCancelClicked"
              >
                <div class="p m-1">
                  <span>Acquisition: </span>
                </div>
                <select name="input-acq" id="input-acq"
                  v-model="acq"
                >
                  <option v-for="spinType in spinTypes"
                    :key=spinType
                    :value="spinType"
                  >
                    {{spinType}}
                  </option>
                </select>
                <button type="button" class="btn btn-sm btn-outline-secondary" @click="editAcqCancelClicked">Cancel</button>
                <button type="button" class="btn btn-sm btn-primary" @click="editAcqOkClicked">Save</button>
              </div>
              <div v-else class="d-flex flex-row mb-1">
                <div>
                  <span>Acquisition: </span>
                  <button type="button" class="btn btn-sm btn-outline-secondary"
                    title="Change the acquired spin" aria-label="Change the acquired spin"
                    @click="editAcqClicked"
                  >
                    {{stateProbeAcq}} <i class="fas fa-pen" aria-hidden="true"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions, mapGetters } from 'vuex'
import InputSyncState from '../common/InputSyncState.vue'

export default {
  name: 'hardware-settings',
  components: {
    InputSyncState
  },
  computed: {
    ...mapState('SimSettings', {
      'refMagnets': state => state.refMagnets,
      'stateB0': state => state.hardware.magnet.b0,
      'stateGyrotronFrequency': state => state.hardware.gyrotron.emFrequency,
      'stateProbeMas': state => state.hardware.probe.masFrequency,
      'stateProbeTemperature': state => state.hardware.probe.temperature,
      'stateProbeMasIncrement': state => state.hardware.probe.masIncrement,
      'stateProbeAcq': state => state.hardware.probe.acq
    }),
    ...mapState('spinsys', ['spins']),

    spinTypes () {
      let result = []
      for (const spin of this.spins) {
        result.push(spin.spinType)
      }
      return [...new Set(result)]
    },
    fieldHFreq () {
      const gyroH = 42.577478518 // MHz * T^-1
      const freq = parseFloat(this.stateB0) * gyroH
      return Number(freq.toPrecision(7))
    },
    fieldEFreq () {
      const gyroEVacuum = 28.02495164 // GHz * T^-1
      const freq = parseFloat(this.stateB0) * gyroEVacuum
      return Number(freq.toPrecision(7))
    }
  },
  methods: {
    init () {
      // this.magneticField = parseFloat(this.stateB0)
      // this.gyrotronFrequency = parseFloat(this.stateGyrotronFrequency) / 1.0e9
      // this.masFrequency = parseFloat(this.stateProbeMas)
      // this.increment = parseFloat(this.stateProbeMasIncrement) * 1.0e9
      // this.temperature = parseFloat(this.stateProbeTemperature)
      // this.acq = this.stateProbeAcq
    },

    ...mapActions('SimSettings', [
      'setMagneticField', 'setGyrotronFrequency',
      'setMas', 'setTemperature', 'setSimIncrement', 'setAcq'
    ]),
    ...mapGetters('SimSettings', [
      'getB0', 'getEmFreq',
      'getMas', 'getTemperature', 'getMasInc', 'getAcq'
    ]),

    syncState () {
      this.init()
    },

    setFieldFreq (fieldValue, freqValue) {
      this.setMagneticField(parseFloat(fieldValue))
      this.setGyrotronFrequencyState(parseFloat(freqValue))
    },
    setGyrotronFrequencyState (value) {
      this.setGyrotronFrequency(parseFloat(value) * 1.0e9)
    },
    setIncrementState (value) {
      this.setSimIncrement(parseFloat(value) * 1.0e-9)
    },
    editAcqClicked () {
      this.editAcq = true
    },
    editAcqOkClicked () {
      this.setAcq(this.acq)
      this.editAcq = false
    },
    editAcqCancelClicked () {
      this.editAcq = false
    }
  },
  data () {
    return {
      masFrequency: 0.0,
      increment: 1e-9,
      temperature: 77,
      acq: 'H1',
      editAcq: false,

      editB0: false
    }
  },
  mounted () {
    this.init()
  }
}
</script>

<style scoped>
.badge-default-btn {
  cursor: pointer;
}
</style>
