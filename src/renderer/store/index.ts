import { createStore } from 'vuex'
import type { EditorState } from '../simulation-config'

import pulseseq from './modules/pulseseq'
import spinsys from './modules/spinsys'
import SimSettings from './modules/SimSettings'
import InputState from './modules/InputState'

export default createStore<EditorState>({
  modules: {
    pulseseq,
    spinsys,
    SimSettings,
    InputState
  },
  strict: import.meta.env.DEV
})
