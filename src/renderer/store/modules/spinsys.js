import defaultEllipsoidAngles from './angles/ellipsoid'

function initDefaultSpinState () {
  return {
    euler: {
      alpha: 0.0,
      beta: 0.0,
      gamma: 0.0
    },
    interactions: [],
    irradiation: [],
    // Kept from a loaded file and saved unchanged; the editor does not edit it.
    customRelaxation: [],
    spins: [],
    spinIds: [],
    spinGroups: [],

    spinId: 0,
    interactionId: 0,

    loadedFromFile: false,

    defaultEllipsoidAngles: defaultEllipsoidAngles
  }
}

// An interaction keeps the id it was given (e.g. read from a file) unless
// another interaction has it; otherwise it gets the next free one.
function claimInteractionId (state, wanted) {
  const taken = id => state.interactions.some(interaction => interaction.id === id)
  if (Number.isInteger(wanted) && !taken(wanted)) {
    return wanted
  }
  while (taken(state.interactionId)) {
    ++state.interactionId
  }
  return state.interactionId++
}

function idNotInEntries (entries, spinId) {
  if (entries.hasOwnProperty('id')) {
    return entries.id !== spinId
  } else {
    return entries.id1 !== spinId && entries.id2 !== spinId
  }
}

const state = initDefaultSpinState()

const getters = {
  getSpinId: state => state.spinId,
  getInteractionId: state => state.interactionId,
  getSpins: state => state.spins,
  getInteractions: state => state.interactions
}

const mutations = {
  newSpin: (state, spin) => {
    if (spin.spinType === 'H') {
      spin.spinType = 'H1'
    }
    state.spins.push(spin)
    state.spinIds.push(spin.id)
  },
  deleteSpin: (state, spinId) => {
    state.spins = state.spins.filter(spin => spin.id !== spinId)
    state.spinIds = state.spinIds.filter(value => value !== spinId)
    state.interactions = state.interactions.filter(
      interaction => idNotInEntries(interaction.entries, spinId)
    )
    state.spinGroups = []
  },
  updateSpin: (state, spin) => {
    const index = state.spins.findIndex(tmpSpin => tmpSpin.id === spin.id)
    if (index !== -1) {
      state.spins.splice(index, 1, spin)
    } else {
      state.spins.push(spin)
    }
  },
  newOneSpinInteraction: (state, payload) => {
    let spin = state.spins.find(spin => spin.id === payload.spinId)
    let interaction = {
      'name': payload.name || ((spin.spinType === 'e') ? 'shielding' : 'csa'),
      'id': claimInteractionId(state, payload.id)
    }
    interaction.entries = Object.assign({}, payload.tensor)
    interaction.entries.id = parseInt(payload.spinId)
    interaction.entries.euler = Object.assign({}, payload.euler)
    state.interactions.push(interaction)
  },
  newTwoSpinInteraction: (state, payload) => {
    let interaction = {
      'name': payload.name,
      'id': claimInteractionId(state, payload.id),
      'entries': {}
    }
    if (payload.hasOwnProperty('value')) { // scalar
      interaction.entries.value = parseFloat(payload.value)
    }

    interaction.entries.id1 = parseInt(payload.spinId1)
    interaction.entries.id2 = parseInt(payload.spinId2)
    state.interactions.push(interaction)
  },
  deleteInteraction: (state, interactionId) => {
    state.interactions = state.interactions.filter(interaction => interaction.id !== interactionId)
  },
  addSpinGroup: (state, spinIds) => {
    state.spinGroups.push([...spinIds])
  },
  removeSpinGroup: (state, position) => {
    state.spinGroups.splice(position, 1)
  },
  resetSpinGroups: (state) => {
    state.spinGroups = []
  },
  setCustomRelaxation: (state, terms) => {
    state.customRelaxation = JSON.parse(JSON.stringify(terms || []))
  },

  resetSpinsys: (state) => {
    state.euler = {alpha: 0.0, beta: 0.0, gamma: 0.0}
    state.spins = []
    state.spinGroups = []
    state.spinIds = []
    state.interactions = []
    state.irradiation = []
    state.customRelaxation = []
    state.spinId = 0
    state.interactionId = 0
  },
  incSpinId: (state) => {
    while (state.spinIds.includes(state.spinId)) {
      ++state.spinId
    }
  },
  incInteractionId: (state) => {
    while (true) {
      let found = state.interactions.findIndex(interaction => interaction.id === state.interactionId)
      if (found === -1) {
        break
      } else {
        ++state.interactionId
      }
    }
  },
  setSpinsysEuler: (state, euler) => {
    state.euler = Object.assign({}, euler)
  },
  setLoaded: (state, value) => {
    state.loadedFromFile = Boolean(value)
  }
}

const actions = {
  addSpin ({ commit }, payload) {
    commit('newSpin', payload)
  },
  removeSpin ({ commit }, spinId) {
    commit('deleteSpin', spinId)
  },
  updateSpin ({ commit }, spin) {
    commit('updateSpin', spin)
  },
  addOneSpinInteraction ({ commit }, payload) {
    commit('newOneSpinInteraction', payload)
  },
  addTwoSpinInteraction ({ commit }, payload) {
    commit('newTwoSpinInteraction', payload)
  },
  removeInteraction ({ commit }, interactionId) {
    commit('deleteInteraction', interactionId)
  },
  addSpinGroup ({ commit }, spinIds) {
    commit('addSpinGroup', spinIds)
  },
  removeSpinGroup ({ commit }, position) {
    commit('removeSpinGroup', position)
  },
  resetSpinGroups ({ commit }) {
    commit('resetSpinGroups')
  },
  setCustomRelaxation ({ commit }, terms) {
    commit('setCustomRelaxation', terms)
  },
  resetSpinsys ({ commit }) {
    commit('resetSpinsys')
  },
  incrementSpinId ({ commit }) {
    commit('incSpinId')
  },
  incrementInteractionId ({ commit }) {
    commit('incInteractionId')
  },
  setSpinsysEuler ({ commit }, euler) {
    commit('setSpinsysEuler', euler)
  },
  setLoadedFromFile ({ commit }, value) {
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
