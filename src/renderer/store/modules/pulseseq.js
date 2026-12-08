const state = {
  name: '',
  increment: 1.0e-9,
  emrs: [],
  sections: [],
  sequence: [],
  channelOptions: ['e'],
  sectionOptions: [
    'Delay', 'Pulse', 'Chirp',
    'Section'
  ],
  loadedFromFile: false
}

const getters = {
  getEmrs: state => state.emrs,
  getEmrByName: state => name => {
    return state.emrs.find(emr => emr.name === name)
  },

  getSections: state => state.sections,
  getSectionByName: state => name => {
    return state.sections.find(section => section.name === name)
  }
}

const mutations = {
  setName: (state, name) => {
    state.name = name.slice(0, name.length)
  },
  setIncrement: (state, inc) => {
    state.increment = parseFloat(inc)
  },
  newEmr: (state, emr) => state.emrs.push(emr),
  removeEmrByName: (state, name) =>
    (state.emrs = state.emrs.filter(tmpEmr => tmpEmr.name !== name)),
  updateEmr: (state, emr) => {
    const updatedEmr = {
      spinType: 'e',
      name: emr.name,
      channels: Object.assign([], emr.channels)
    }
    if (emr.hasOwnProperty('edit')) {
      if (emr.edit === 'add') {
        state.emrs.push(updatedEmr)
      } else { // 'edit'
        if (emr.hasOwnProperty('index')) {
          const previous = state.emrs[emr.index]
          state.emrs.splice(emr.index, 1, updatedEmr)
          if (previous && previous.name !== updatedEmr.name) {
            for (const section of state.sections) {
              if (section.type === 'Pulse' || section.type === 'Chirp') {
                section.names = section.names.map(name => name === previous.name ? updatedEmr.name : name)
              }
            }
          }
        } else { // otherwise derive index from name
          const index = state.emrs.findIndex(tmpEmr => tmpEmr.name === emr.name)
          if (index !== -1) { // if it was actually in the list
            state.emrs.splice(index, 1, updatedEmr)
          } else {
            state.emrs.push(updatedEmr)
          }
        }
      }
    } else {
      const index = state.emrs.findIndex(tmpEmr => tmpEmr.name === emr.name)
      if (index !== -1) { // if it was actually in the list
        state.emrs.splice(index, 1, updatedEmr)
      } else {
        state.emrs.push(updatedEmr)
      }
    }
  },

  newSection: (state, section) => state.sections.push(section),
  removeSectionByName: (state, name) => {
    state.sections = state.sections.filter(section => section.name !== name)
    state.sequence = state.sequence.filter(sectionName => sectionName !== name)
  },
  updateSection: (state, { previousName, ...section }) => {
    const index = state.sections.findIndex(tmpSection => tmpSection.name === (previousName || section.name))
    if (index !== -1) {
      state.sections.splice(index, 1, section)
    } else {
      state.sections.push(section)
    }
    if (previousName && previousName !== section.name) {
      const rename = name => name === previousName ? section.name : name
      state.sequence = state.sequence.map(rename)
      for (const parent of state.sections) {
        if (parent.type === 'Section') {
          parent.names = parent.names.map(rename)
        }
      }
    }
  },

  newSubSequence: (state, subseqName) => state.sequence.push(subseqName),
  removeSubSequenceByName: (state, subseqName) => {
    state.sequence = state.sequence.filter(name => name !== subseqName)
  },
  removeSubSequenceAt: (state, index) => {
    state.sequence.splice(index, 1)
  },
  moveSubSequence: (state, { from, to }) => {
    if (to < 0 || to >= state.sequence.length) return
    const [name] = state.sequence.splice(from, 1)
    state.sequence.splice(to, 0, name)
  },
  resetPulseseq: (state) => {
    state.increment = 1.0e-9
    state.emrs = []
    state.sections = []
    state.sequence = []
  },
  setLoaded: (state, value) => {
    state.loadedFromFile = Boolean(value)
  }
}

const actions = {
  setName ({ commit }, name) {
    commit('setName', name)
  },
  setIncrement ({ commit }, inc) {
    commit('setIncrement', inc)
  },
  addEmr ({ commit }, emr) {
    commit('newEmr', emr)
  },
  deleteEmrByName ({ state, commit }, name) {
    const section = state.sections.find(section =>
      (section.type === 'Pulse' || section.type === 'Chirp') && section.names.includes(name))
    if (section) {
      throw new Error(`EMR component [${name}] is used by section [${section.name}].`)
    }
    commit('removeEmrByName', name)
  },
  updateEmr ({ commit }, emr) {
    commit('updateEmr', emr)
  },
  addSection ({ commit }, section) {
    commit('newSection', section)
  },
  deleteSectionByName ({ state, commit }, name) {
    const parent = state.sections.find(section =>
      section.name !== name && section.type === 'Section' && section.names.includes(name))
    if (parent) {
      throw new Error(`Section [${name}] is used by section [${parent.name}].`)
    }
    commit('removeSectionByName', name)
  },
  updateSection ({ commit }, section) {
    commit('updateSection', section)
  },
  addSectionToSequence ({ commit }, sectionName) {
    commit('newSubSequence', sectionName)
  },
  deleteNameInSequence ({ commit }, sectionName) {
    commit('removeSubSequenceByName', sectionName)
  },
  removeFromSequenceAt ({ commit }, index) {
    commit('removeSubSequenceAt', index)
  },
  moveInSequence ({ commit }, payload) {
    commit('moveSubSequence', payload)
  },
  resetPulseseq ({ commit }) {
    commit('resetPulseseq')
  },
  setLoaded ({ commit }, value) {
    commit('setLoaded', value)
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}
