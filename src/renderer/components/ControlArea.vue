<template>
  <div id="control-area">
    <header class="app-bar">
      <div class="app-bar-inner">
        <div class="app-brand">
          <span class="brand-mark" aria-hidden="true"><i class="fas fa-atom"></i></span>
          <span>DNPSoup</span>
        </div>
        <div class="file-actions" role="group" aria-label="Configuration">
          <button class="btn btn-sm toolbar-button" @click="loadFromFileClicked">
            <i class="far fa-folder-open" aria-hidden="true"></i> Load<span class="file-label"> from File</span>
          </button>
          <button class="btn btn-sm toolbar-button" @click="saveToFileClicked">
            <i class="far fa-save" aria-hidden="true"></i> Save<span class="file-label"> to File</span>
          </button>
          <button class="btn btn-sm toolbar-button" @click="resetClicked">
            <i class="fas fa-undo-alt" aria-hidden="true"></i> Reset
          </button>
        </div>
        <div class="run-actions" role="group" aria-label="Simulation">
          <button v-if="runActive" class="btn btn-sm toolbar-button"
            :disabled="runStatus === 'cancelling'" @click="cancelRun">
            Cancel
          </button>
          <button class="btn btn-sm run-button" :disabled="runActive || choosingExecutable" @click="runClicked">
            <i :class="runActive ? 'fas fa-circle-notch fa-spin' : 'fas fa-play'" aria-hidden="true"></i>
            {{ runActive ? 'Running…' : 'Run' }}
          </button>
        </div>
      </div>
    </header>

    <slot/>

    <footer class="run-footer">
      <div class="run-footer-inner">
        <details v-if="runLog" class="run-log-details">
          <summary>Simulation log</summary>
          <pre class="simulation-log" tabindex="0">{{ runLog }}</pre>
        </details>
        <div class="run-footer-row">
          <div class="run-state" role="status" aria-live="polite">
            <span class="status-dot" :class="runStatus" aria-hidden="true"></span>
            <span v-if="runError" class="simulation-error text-danger">{{ runError }}</span>
            <strong v-else-if="runStatus === 'running'">Running simulation</strong>
            <strong v-else-if="runStatus === 'cancelling'">Cancelling simulation</strong>
            <strong v-else-if="runStatus === 'cancelled'">Simulation cancelled</strong>
            <strong v-else-if="runStatus === 'completed'">Simulation completed</strong>
            <span v-else-if="!simulation.task.name || simulation.task.name === 'Default'">Choose a simulation task in Settings</span>
            <span v-else>Ready</span>
            <button v-if="resultPath" class="btn btn-sm footer-button" :title="resultPath" @click="showResult">
              Show in Folder
            </button>
          </div>
          <div class="runtime">
            <small class="simulation-path" :title="executable">
              {{ executable ? (executable === bundledExecutable ? 'Bundled simulator' : 'Custom simulator') : 'No simulator selected' }}
            </small>
            <button class="btn btn-sm footer-button" :disabled="runActive || choosingExecutable" @click="chooseExecutable">
              Choose Executable
            </button>
            <button v-if="bundledExecutable && executable !== bundledExecutable"
              class="btn btn-sm footer-button" :disabled="runActive || choosingExecutable" @click="useBundledExecutable">
              Use Bundled
            </button>
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>

<script>
import { mapState, mapActions } from 'vuex'

export default {
  name: 'control-area',
  data () {
    return {
      executable: '',
      bundledExecutable: '',
      choosingExecutable: false,
      runStatus: '',
      runError: '',
      runLog: '',
      resultPath: ''
    }
  },
  computed: {
    runActive () {
      return ['running', 'cancelling'].includes(this.runStatus)
    },
    ...mapState('spinsys', ['euler', 'spins', 'interactions', 'spinGroups']),
    ...mapState('pulseseq', [
      'increment', 'emrs', 'sections', 'sequence', 'name'
    ]),
    ...mapState('SimSettings', [
      'sample', 'simulation', 'hardware'
    ])
  },
  async mounted () {
    if (!window.dnpsoupDesktop) return
    this.removeLogListener = window.dnpsoupDesktop.onSimulationLog(this.appendRunLog)
    try {
      const { executable, bundledExecutable } = await window.dnpsoupDesktop.getExecutable()
      this.executable = executable
      this.bundledExecutable = bundledExecutable
    } catch (error) {
      this.runError = error.message
    }
  },
  beforeDestroy () {
    if (this.removeLogListener) this.removeLogListener()
  },
  methods: {
    ...mapActions('spinsys', [
      'addSpin', 'addOneSpinInteraction', 'addTwoSpinInteraction', 'resetSpinsys',
      'incrementSpinId', 'incrementInteractionId',
      'setSpinsysEuler', 'addSpinGroup', 'resetSpinGroups'
    ]),
    ...mapActions('pulseseq', [
      'setName', 'setIncrement',
      'addEmr', 'addSection', 'addSectionToSequence', 'resetPulseseq'
    ]),
    ...mapActions('SimSettings', [
      'setNumCores', 'setTaskName', 'setSamplingStepSize',
      'setEmrRangeBegin', 'setEmrRangeEnd', 'setEmrRangeStep',
      'setFieldRangeBegin', 'setFieldRangeEnd', 'setFieldRangeStep',
      'setScanType', 'setScanType1', 'setScanType2',
      'setScanSpin', 'setScanSpin1', 'setScanSpin2',
      'setScanName', 'setScanName1', 'setScanName2',
      'setScanRangeBegin', 'setScanRangeEnd', 'setScanRangeStep',
      'setScanRange1Begin', 'setScanRange1End', 'setScanRange1Step',
      'setScanRange2Begin', 'setScanRange2End', 'setScanRange2Step',
      'setXtalEulerAlpha', 'setXtalEulerBeta', 'setXtalEulerGamma',
      'setSampleEuler', 'setEulerPowderOption', 'setEulerZCWValue',
      'setEulerZCWPowderSphere', 'addEuler',
      'setMagneticField', 'setGyrotronFrequency',
      'setProbe', 'setMas', 'setTemperature',
      'setAcq',
      'setSimIncrement',
      'setSimLoaded',
      'resetSimSettings'
    ]),
    ...mapActions('pulseseq', {
      'setPulseseqLoaded': state => state.setLoaded
    }),
    ...mapActions('spinsys', {
      'setSpinsysLoaded': state => state.setLoaded
    }),

    prepareSpinsysOutput () {
      let result = {
        euler: {
          alpha: parseFloat(this.euler.alpha) / 180.0 * Math.PI,
          beta: parseFloat(this.euler.beta) / 180.0 * Math.PI,
          gamma: parseFloat(this.euler.gamma) / 180.0 * Math.PI
        },
        interactions: [],
        spins: {},
        irradiation: []
      }
      for (const spin of this.spins) {
        let tempSpin = {
          type: spin.spinType,
          x: parseFloat(spin.x),
          y: parseFloat(spin.y),
          z: parseFloat(spin.z),
          t1: parseFloat(spin.t1),
          t2: parseFloat(spin.t2)
        }
        result.spins[spin.id] = Object.assign({}, tempSpin)
      }
      for (const interaction of this.interactions) {
        if (!interaction.hasOwnProperty('entries')) {
          // unknown interaction
          result.interactions.push(Object.assign({}, interaction))
        } else if (interaction.entries.hasOwnProperty('id1')) {
          // two spin interaction
          result.interactions.push(Object.assign({}, interaction))
        } else {
          // one spin interaction
          let tempInteraction = {
            name: interaction['name'],
            id: parseInt(interaction.id)
          }
          tempInteraction['entries'] = {
            x: parseFloat(interaction.entries.x),
            y: parseFloat(interaction.entries.y),
            z: parseFloat(interaction.entries.z),
            id: parseInt(interaction.entries.id),
            euler: {
              alpha: parseFloat(interaction.entries.euler.alpha) / 180.0 * Math.PI,
              beta: parseFloat(interaction.entries.euler.beta) / 180.0 * Math.PI,
              gamma: parseFloat(interaction.entries.euler.gamma) / 180.0 * Math.PI
            }
          }
          result.interactions.push(Object.assign({}, tempInteraction))
        }
      }
      for (const emr of this.emrs) {
        for (const channel of emr.channels) {
          let channelName = channel.spinType
          if (!result.irradiation.includes(channelName)) {
            result.irradiation.push(channelName)
          }
        }
      }
      if (this.spinGroups.length > 0) {
        result['spin-groups'] = []
        for (const spinGroup of this.spinGroups) {
          let tmp = []
          for (const spinId of spinGroup) {
            tmp.push(spinId)
          }
          result['spin-groups'].push([...tmp])
        }
      }
      return result
    },
    preparePulseseqOutput () {
      let result = {
        name: this.name,
        increment: parseFloat(this.increment),
        components: {},
        sections: {},
        sequence: Object.assign([], this.sequence)
      }
      for (const emr of this.emrs) {
        let emrContent = {}
        for (const channel of emr.channels) {
          let tempChannel = {
            frequency: parseFloat(channel.frequency),
            phase: parseFloat(channel.phase),
            offset: channel.offset == null ? 0 : parseFloat(channel.offset)
          }
          emrContent[channel.spinType] = tempChannel
        }
        result.components[emr.name] = emrContent
      }
      for (const section of this.sections) {
        let sectionContent = {
          type: section.type,
          size: section.size,
          names: Object.assign([], section.names),
          params: Object.assign({}, section.params)
        }
        if (section.type === 'Chirp' && section.hasOwnProperty('span')) {
          sectionContent['span'] = parseFloat(section.span)
          sectionContent['spin type'] = section.spinType
        }
        if (section.hasOwnProperty('phase0')) {
          sectionContent['phase0'] = Object.assign({}, section.phase0)
        }
        result.sections[section.name] = sectionContent
      }
      return result
    },
    prepareSettingsOutput () {
      let result = {
        euler: {
          alpha: parseFloat(this.sample.euler.alpha) / 180.0 * Math.PI,
          beta: parseFloat(this.sample.euler.beta) / 180.0 * Math.PI,
          gamma: parseFloat(this.sample.euler.gamma) / 180.0 * Math.PI
        },
        ncores: parseInt(this.simulation.ncores),
        acq: this.hardware.probe.acq,
        Magnet: {
          b0: parseFloat(this.hardware.magnet.b0)
        },
        Gyrotron: {
          em_frequency: parseFloat(this.hardware.gyrotron.emFrequency)
        },
        Probe: {
          mas_frequency: parseFloat(this.hardware.probe.masFrequency),
          temperature: parseFloat(this.hardware.probe.temperature),
          mas_increment: parseFloat(this.hardware.probe.masIncrement)
        },
        task: this.simulation.task.name
      }
      if (result.task === 'Scan1d') {
        result.task = 'scan1d'
      }
      if (result.task === 'Scan2d') {
        result.task = 'scan2d'
      }
      if (['zcw', 'eulers'].includes(this.sample.eulerOption)) {
        if (this.sample.eulerOption === 'zcw') {
          result['euler_scheme'] = {
            zcw: parseInt(this.sample.eulerScheme.zcw),
            sphere: parseInt(this.sample.eulerScheme.sphere)
          }
        } else {
          result.eulers = []
          for (const euler of this.sample.eulers) {
            let tempEuler = {
              alpha: parseFloat(euler.alpha) / 180.0 * Math.PI,
              beta: parseFloat(euler.beta) / 180.0 * Math.PI,
              gamma: parseFloat(euler.gamma) / 180.0 * Math.PI
            }
            result.eulers.push(tempEuler)
          }
        }
      }
      switch (result.task) {
        case 'EigenValues':
          break
        case 'BuildUp':
          result['task details'] = {
            'sampling_step_size': this.simulation.task.taskDetails.samplingStepSize
          }
          break
        case 'Intensity':
          break
        case 'PowderIntensity':
          break
        case 'PowderBuildUp':
          result['task details'] = {
            'sampling_step_size': this.simulation.task.taskDetails.samplingStepSize
          }
          break
        case 'PowderBuildUpEnhancement':
          result['task details'] = {
            'sampling_step_size': this.simulation.task.taskDetails.samplingStepSize
          }
          break
        case 'FieldProfile':
          if (this.simulation.task.taskDetails.fieldRange.begin === 0 &&
            this.simulation.task.taskDetails.fieldRange.end === 0 &&
            this.simulation.task.taskDetails.fieldRange.step === 0
          ) {
            result['emr range'] = Object.assign(
              {}, this.simulation.task.taskDetails.emrRange
            )
          } else {
            result['field range'] = Object.assign(
              {}, this.simulation.task.taskDetails.fieldRange
            )
          }
          break
        case 'scan1d': case 'Scan1d':
          result['task details'] = {
            type: this.simulation.task.taskDetails.type,
            spin: this.simulation.task.taskDetails.spin,
            name: this.simulation.task.taskDetails.name,
            range: Object.assign({}, this.simulation.task.taskDetails.range)
          }
          break
        case 'scan2d': case 'Scan2d':
          result['task details'] = {
            type1: this.simulation.task.taskDetails.type1,
            spin1: this.simulation.task.taskDetails.spin1,
            name1: this.simulation.task.taskDetails.name1,
            range1: Object.assign({}, this.simulation.task.taskDetails.range1),
            type2: this.simulation.task.taskDetails.type2,
            spin2: this.simulation.task.taskDetails.spin2,
            name2: this.simulation.task.taskDetails.name2,
            range2: Object.assign({}, this.simulation.task.taskDetails.range2)
          }
          break
        default:
          break
      }
      return result
    },
    prepareOutput () {
      const spinsysStr = this.prepareSpinsysOutput()
      const pulseseqStr = this.preparePulseseqOutput()
      this.validatePulseReferences(pulseseqStr)
      const settingsStr = this.prepareSettingsOutput()
      let result = {
        spinsys: spinsysStr,
        pulseseq: pulseseqStr,
        settings: settingsStr
      }
      return JSON.stringify(result, null, 2)
    },
    prepareInput (content) {
      let configurations = JSON.parse(content)
      let spinsys = configurations['spinsys']
      let pulseseq = configurations['pulseseq']
      let settings = configurations['settings']
      this.validatePulseReferences(pulseseq)
      this.populateSpinsys(spinsys)
      this.populatePulseseq(pulseseq)
      this.populateSettings(settings)
      this.setSpinsysLoaded(true)
      this.setPulseseqLoaded(true)
      this.setSimLoaded(true)
    },
    validatePulseReferences (pulseseq) {
      if (!pulseseq || typeof pulseseq !== 'object' || Array.isArray(pulseseq)) {
        throw new Error('The input needs a pulse sequence.')
      }
      const { components, sections = {}, sequence = [] } = pulseseq
      const hasName = (entries, name) => Object.prototype.hasOwnProperty.call(entries, name)
      const visiting = new Set()
      const visited = new Set()
      const visit = name => {
        if (visited.has(name)) return
        if (visiting.has(name)) {
          throw new Error(`Cycle in pulse sequence at section [${name}].`)
        }
        visiting.add(name)
        const section = sections[name]
        const names = section.names || []
        const type = section.type.toLowerCase()
        if (type === 'section') {
          if (names.length === 0 && section.size > 0) {
            throw new Error(`Section [${name}] has no members.`)
          }
          for (const member of names) {
            if (!hasName(sections, member)) {
              throw new Error(`Section [${name}] references unknown section [${member}].`)
            }
            visit(member)
          }
        } else if (['pulse', 'chirp', 'chirppulse', 'chirp-pulse'].includes(type)) {
          if (names.length === 0) {
            throw new Error(`Section [${name}] is missing its EMR component.`)
          }
          if (!hasName(components || {}, names[0])) {
            throw new Error(`Section [${name}] references unknown EMR component [${names[0]}].`)
          }
        }
        visiting.delete(name)
        visited.add(name)
      }
      for (const name of sequence) {
        if (!hasName(sections, name)) {
          throw new Error(`Sequence references unknown section [${name}].`)
        }
      }
      Object.keys(sections).forEach(visit)
    },
    populateSpinsys (spinsys) {
      this.resetSpinsys()
      this.incrementSpinId()
      let euler = {
        alpha: parseFloat(spinsys.euler.alpha) / Math.PI * 180.0,
        beta: parseFloat(spinsys.euler.beta) / Math.PI * 180.0,
        gamma: parseFloat(spinsys.euler.gamma) / Math.PI * 180.0
      }
      this.setSpinsysEuler(euler)
      for (const spinId in spinsys.spins) {
        let spin = {
          id: parseInt(spinId),
          x: parseFloat(spinsys.spins[spinId].x),
          y: parseFloat(spinsys.spins[spinId].y),
          z: parseFloat(spinsys.spins[spinId].z),
          spinType: spinsys.spins[spinId].type,
          t1: parseFloat(spinsys.spins[spinId].t1),
          t2: parseFloat(spinsys.spins[spinId].t2)
        }
        this.addSpin(spin)
        this.incrementSpinId()
      }
      for (const interaction of spinsys.interactions) {
        switch (interaction.name) {
          case 'shielding': case 'Shielding': case 'csa' : case 'CSA':
            let temp1 = {
              name: interaction.name.toLowerCase(),
              tensor: {
                x: parseFloat(interaction.entries.x),
                y: parseFloat(interaction.entries.y),
                z: parseFloat(interaction.entries.z)
              },
              spinId: parseInt(interaction.entries.id),
              euler: {
                alpha: parseFloat(interaction.entries.euler.alpha) / Math.PI * 180.0,
                beta: parseFloat(interaction.entries.euler.beta) / Math.PI * 180.0,
                gamma: parseFloat(interaction.entries.euler.gamma) / Math.PI * 180.0
              }
            }
            this.addOneSpinInteraction(temp1)
            // this.incrementInteractionId()
            break
          default:
            let temp2 = {
              name: interaction.name.toLowerCase(),
              spinId1: parseInt(interaction.entries.id1),
              spinId2: parseInt(interaction.entries.id2)
            }
            if (interaction.entries.hasOwnProperty('value')) {
              temp2['value'] = parseFloat(interaction.entries.value)
            }
            this.addTwoSpinInteraction(temp2)
            // this.incrementInteractionId()
            break
        }
        this.resetSpinGroups()
        if (spinsys.hasOwnProperty('spin-groups')) {
          for (const spinIds of spinsys['spin-groups']) {
            this.addSpinGroup(spinIds)
          }
        }
      }
    },
    populatePulseseq (pulseseq) {
      this.resetPulseseq()
      if (pulseseq.hasOwnProperty('name')) {
        this.setName(pulseseq.name)
      } else {
        this.setName('Default')
      }
      if (pulseseq.hasOwnProperty('increment')) {
        this.setIncrement(parseFloat(pulseseq.increment))
      }
      for (const compName in pulseseq.components) {
        let tempEmr = {
          name: compName,
          channels: []
        }
        for (const channelName in pulseseq.components[compName]) {
          const channel = pulseseq.components[compName][channelName]
          let tempChannel = {
            frequency: parseFloat(channel.frequency),
            offset: channel.offset == null ? 0 : parseFloat(channel.offset),
            phase: parseFloat(channel.phase),
            spinType: channelName
          }
          tempEmr.channels.push(tempChannel)
        }
        this.addEmr(tempEmr)
      }
      for (const secName in pulseseq.sections) {
        let tempSection = Object.assign({}, pulseseq.sections[secName])
        tempSection['name'] = secName
        tempSection.names = Object.assign([], tempSection.names)
        const type = tempSection.type.toLowerCase()
        if (['chirp', 'chirppulse', 'chirp-pulse'].includes(type)) {
          tempSection.type = 'Chirp'
          tempSection.span = parseFloat(tempSection.span)
          tempSection.spinType = tempSection['spin type']
        } else if (type === 'section') {
          tempSection.type = 'Section'
          tempSection.phase0 = Object.assign({ reset: false, seed: 0 }, tempSection.phase0)
        } else if (type === 'pulse' || type === 'delay') {
          tempSection.type = type === 'pulse' ? 'Pulse' : 'Delay'
        }
        this.addSection(Object.assign({}, tempSection))
      }
      for (const subseq of pulseseq.sequence || []) {
        this.addSectionToSequence(subseq)
      }
    },
    populateSettings (settings) {
      this.resetSimSettings()
      let tempSimEuler = {
        alpha: parseFloat(settings.euler.alpha) / Math.PI * 180.0,
        beta: parseFloat(settings.euler.beta) / Math.PI * 180.0,
        gamma: parseFloat(settings.euler.gamma) / Math.PI * 180.0
      }
      this.setSampleEuler(tempSimEuler)
      if (settings.hasOwnProperty('euler_scheme')) {
        this.setEulerPowderOption('zcw')
        this.setEulerZCWValue(parseInt(settings.euler_scheme.zcw))
        if (settings.euler_scheme.hasOwnProperty('sphere')) {
          this.setEulerZCWPowderSphere(parseInt(settings.euler_scheme.sphere))
        }
      } else if (settings.hasOwnProperty('eulers')) {
        this.setEulerPowderOption('eulers')
        for (const tempPowderEuler of settings.eulers) {
          let tempPowderEulerDegree = {
            alpha: parseFloat(tempPowderEuler.alpha) / Math.PI * 180.0,
            beta: parseFloat(tempPowderEuler.beta) / Math.PI * 180.0,
            gamma: parseFloat(tempPowderEuler.gamma) / Math.PI * 180.0
          }
          this.addEuler(tempPowderEulerDegree)
        }
      }
      this.setNumCores(parseInt(settings.ncores))
      this.setAcq(settings.acq)
      this.setTaskName(settings.task)
      // console.log(`settings.task: ${settings.task}`)
      if (settings.hasOwnProperty('Magnet')) {
        this.setMagneticField(parseFloat(settings.Magnet.b0))
      }
      if (settings.hasOwnProperty('Gyrotron')) {
        this.setGyrotronFrequency(parseFloat(settings.Gyrotron.em_frequency))
      }
      this.setSimIncrement(parseFloat(settings.Probe.mas_increment))
      this.setTemperature(parseFloat(settings.Probe.temperature))
      this.setMas(parseFloat(settings.Probe.mas_frequency))
      switch (settings.task) {
        case 'FieldProfile':
          if (settings.hasOwnProperty('field range')) {
            this.setFieldRangeBegin(parseFloat(settings['field range'].begin))
            this.setFieldRangeEnd(parseFloat(settings['field range'].end))
            this.setFieldRangeStep(parseFloat(settings['field range'].step))
          } else if (settings.hasOwnProperty('emr range')) {
            this.setEmrRangeBegin(parseFloat(settings['emr range'].begin))
            this.setEmrRangeEnd(parseFloat(settings['emr range'].end))
            this.setEmrRangeStep(parseFloat(settings['emr range'].step))
          }
          break
        case 'scan1d': case 'Scan1d':
          this.setScanType(settings['task details'].type)
          this.setScanName(settings['task details'].name)
          this.setScanRangeBegin(parseFloat(settings['task details'].range.begin))
          this.setScanRangeEnd(parseFloat(settings['task details'].range.end))
          this.setScanRangeStep(parseFloat(settings['task details'].range.step))
          if (settings['task details'].hasOwnProperty('spin')) {
            this.setScanSpin(settings['task details'].spin)
          }
          break
        case 'scan2d': case 'Scan2d':
          this.setScanType1(settings['task details'].type1)
          this.setScanName1(settings['task details'].name1)
          this.setScanRange1Begin(parseFloat(settings['task details'].range1.begin))
          this.setScanRange1End(parseFloat(settings['task details'].range1.end))
          this.setScanRange1Step(parseFloat(settings['task details'].range1.step))
          if (settings['task details'].hasOwnProperty('spin1')) {
            this.setScanSpin1(settings['task details'].spin1)
          }
          this.setScanType2(settings['task details'].type2)
          this.setScanName2(settings['task details'].name2)
          this.setScanRange2Begin(parseFloat(settings['task details'].range2.begin))
          this.setScanRange2End(parseFloat(settings['task details'].range2.end))
          this.setScanRange2Step(parseFloat(settings['task details'].range2.step))
          if (settings['task details'].hasOwnProperty('spin2')) {
            this.setScanSpin2(settings['task details'].spin2)
          }
          break
        case 'BuildUp': case 'PowderBuildUp': case 'PowderBuildUpEnhancement':
          if (settings.hasOwnProperty('task details')) {
            if (settings['task details'].hasOwnProperty('sampling_step_size')) {
              this.setSamplingStepSize(parseInt(settings['task details']['sampling_step_size']))
            }
          }
          break
        default:
          break
      }
      if (settings.hasOwnProperty('field range')) {
        this.setFieldRangeBegin(parseFloat(settings['field range'].begin))
        this.setFieldRangeEnd(parseFloat(settings['field range'].end))
        this.setFieldRangeStep(parseFloat(settings['field range'].step))
      } else if (settings.hasOwnProperty('emr range')) {
        this.setEmrRangeBegin(parseFloat(settings['emr range'].begin))
        this.setEmrRangeEnd(parseFloat(settings['emr range'].end))
        this.setEmrRangeStep(parseFloat(settings['emr range'].step))
      }
    },
    async saveToFileClicked () {
      try {
        await window.dnpsoupDesktop.saveConfiguration(this.prepareOutput())
      } catch (err) {
        alert(err.message)
      }
    },
    async loadFromFileClicked () {
      try {
        const content = await window.dnpsoupDesktop.openConfiguration()
        if (content !== null) this.prepareInput(content)
      } catch (err) {
        alert(err.message)
      }
    },
    resetClicked () {
      this.setSpinsysLoaded(false)
      this.setPulseseqLoaded(false)
      this.setSimLoaded(false)
      this.resetSpinsys()
      this.resetPulseseq()
      this.resetSimSettings()
    },
    appendRunLog (text) {
      this.runLog = (this.runLog + text).slice(-48 * 1024)
    },
    async chooseExecutable () {
      this.choosingExecutable = true
      this.runError = ''
      try {
        const executable = await window.dnpsoupDesktop.chooseExecutable()
        if (executable) this.executable = executable
        return executable
      } catch (error) {
        this.runError = error.message
      } finally {
        this.choosingExecutable = false
      }
    },
    async useBundledExecutable () {
      this.choosingExecutable = true
      this.runError = ''
      try {
        this.executable = await window.dnpsoupDesktop.useBundledExecutable()
      } catch (error) {
        this.runError = error.message
      } finally {
        this.choosingExecutable = false
      }
    },
    async runClicked () {
      if (this.runActive || this.choosingExecutable) return
      this.runError = ''
      this.runLog = ''
      this.runStatus = ''
      this.resultPath = ''
      try {
        const task = this.simulation.task.name
        if (!task || task === 'Default') {
          throw new Error('Choose a simulation task under Settings → Task Settings. Select Intensity for a quick check.')
        }
        const input = this.prepareOutput()
        if (!this.executable && !await this.chooseExecutable()) return
        this.runStatus = 'running'
        const run = await window.dnpsoupDesktop.runSimulation(input)
        this.runStatus = run.status
        this.resultPath = run.resultPath || ''
        this.runError = run.error || ''
        if (this.resultPath) this.$emit('result-ready', this.resultPath)
      } catch (error) {
        this.runStatus = 'failed'
        this.runError = error.message
      }
    },
    async cancelRun () {
      if (this.runStatus !== 'running') return
      this.runStatus = 'cancelling'
      try {
        await window.dnpsoupDesktop.cancelSimulation()
      } catch (error) {
        if (this.runStatus === 'cancelling') this.runStatus = 'running'
        this.runError = error.message
      }
    },
    async showResult () {
      try {
        await window.dnpsoupDesktop.showResult()
      } catch (error) {
        this.runError = error.message
      }
    }
  }
}
</script>

<style scoped>
#control-area {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  height: 100%;
  overflow: hidden;
}

.app-bar {
  background: #142b4d;
  color: #f1f6ff;
  border-bottom: 1px solid #2b466c;
}

.app-bar-inner,
.run-footer-inner {
  max-width: 1536px;
  margin: 0 auto;
  padding-inline: clamp(12px, 2.15vw, 30px);
}

.app-bar-inner {
  display: flex;
  align-items: center;
  gap: clamp(8px, 2vw, 26px);
  min-height: 64px;
}

.app-brand {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: .65rem;
  color: #fff;
  font-size: 1.25rem;
  font-weight: 730;
  letter-spacing: -.035em;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid #496797;
  border-radius: 10px;
  background: #244472;
  color: #bbd5ff;
  font-size: 1.1rem;
}

.file-actions,
.run-actions {
  display: flex;
  align-items: center;
  gap: .25rem;
}

.run-actions {
  margin-left: auto;
}

.toolbar-button {
  padding: .4rem .6rem;
  color: #e3edff;
  white-space: nowrap;
}

.toolbar-button:hover:not(:disabled) {
  background: #274873;
  color: #fff;
}

.toolbar-button i,
.run-button i {
  margin-right: .25rem;
}

.run-button {
  min-width: 76px;
  padding: .42rem .75rem;
  border-color: transparent;
  background: #abcaff;
  color: #122d5d;
}

.run-button:hover:not(:disabled) {
  background: #c6daff;
  color: #122d5d;
}

.run-footer {
  border-top: 1px solid var(--border);
  background: var(--surface);
}

.run-footer-row,
.run-state,
.runtime {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .35rem .55rem;
}

.run-footer-row {
  justify-content: space-between;
  min-height: 48px;
  padding-block: .35rem;
}

.run-state,
.runtime {
  min-width: 0;
  color: var(--muted);
  font-size: .82rem;
}

.status-dot {
  width: .55rem;
  height: .55rem;
  flex: 0 0 auto;
  border-radius: 50%;
  background: #889bb5;
}

.status-dot.completed { background: var(--accent); }
.status-dot.running, .status-dot.cancelling { background: #ad6e19; }
.status-dot.failed { background: var(--danger); }

.footer-button {
  padding: .15rem .4rem;
  color: var(--accent);
  font-size: .8rem;
}

.footer-button:hover:not(:disabled) {
  background: var(--accent-soft);
  color: var(--accent-hover);
}

.run-log-details {
  margin-top: .25rem;
  color: var(--muted);
  font-size: .82rem;
}

.run-log-details summary {
  width: fit-content;
  padding: .2rem .3rem;
  cursor: pointer;
}

.simulation-log {
  max-height: 23vh;
  margin: .25rem 0 0;
  overflow: auto;
  padding: .65rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface-subtle);
  font: .75rem/1.5 var(--mono);
  white-space: pre-wrap;
}

.simulation-error {
  max-height: 18vh;
  overflow: auto;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

@media (max-width: 840px) {
  .file-label {
    display: none;
  }
}

@media (max-width: 600px) {
  .brand-mark {
    width: 28px;
    height: 28px;
  }

  .app-brand {
    gap: .4rem;
    font-size: 1.1rem;
  }

  .toolbar-button {
    padding-inline: .4rem;
  }
}
</style>
