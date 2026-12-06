const assert = require('assert/strict')
const { readFileSync } = require('fs')
const path = require('path')
const test = require('node:test')
const { compileFunction } = require('vm')
const Vue = require('vue')

process.env.BABEL_DISABLE_CACHE = '1'
const babel = require('babel-core')
const { parseComponent } = require('vue-template-compiler')

const babelOptions = {
  babelrc: false,
  presets: [['env', { targets: { node: 'current' } }], 'stage-0']
}
require('babel-register')(babelOptions)

const store = require('../src/renderer/store').default
const componentPath = path.join(__dirname, '../src/renderer/components/ControlArea.vue')
const { script } = parseComponent(readFileSync(componentPath, 'utf8'))
const { code } = babel.transform(script.content, babelOptions)
const componentModule = { exports: {} }

// Exercise the component options without starting Electron or opening dialogs.
const componentRequire = name => name === 'electron' ? {} : require(name)
const loadComponent = compileFunction(code, ['require', 'module', 'exports'], { filename: componentPath })
loadComponent(componentRequire, componentModule, componentModule.exports)
const ControlArea = Vue.extend(componentModule.exports.default)

function createEditor () {
  const editor = new ControlArea({ store })
  editor.resetClicked()
  return editor
}

function pulseSequence () {
  return {
    name: 'Sweep',
    increment: 1e-9,
    components: {
      source: { e: { frequency: 1e6, phase: 90 }, H: { frequency: 2e6, phase: 0, offset: -10 } }
    },
    sections: {
      chirp: { type: 'Chirp', size: 10, names: ['source'], span: -30e6, 'spin type': 'e', params: {} },
      loop: { type: 'Section', size: 2, names: ['chirp'], phase0: { reset: true, seed: 17 }, params: {} }
    },
    sequence: ['loop']
  }
}

test('pulse JSON round trips with chirp, phase reset, and EMR offsets', () => {
  const editor = createEditor()
  const input = pulseSequence()

  editor.populatePulseseq(input)
  const output = JSON.parse(editor.prepareOutput()).pulseseq
  assert.deepEqual(output.sections, input.sections)
  assert.deepEqual(output.sequence, input.sequence)
  assert.equal(output.components.source.e.offset, 0)
  assert.equal(output.components.source.H.offset, -10)

  input.components.source.e.offset = null
  editor.populatePulseseq(input)
  assert.equal(JSON.parse(editor.prepareOutput()).pulseseq.components.source.e.offset, 0)
})

test('2D scan import and export preserve each spin and range', () => {
  const editor = createEditor()
  const settings = editor.prepareSettingsOutput()
  settings.task = 'scan2d'
  settings['task details'] = {
    type1: 'GammaB1',
    spin1: 'e',
    name1: 'source',
    range1: { begin: 1e6, end: 3e6, step: 1e6 },
    type2: 'EmrPhase',
    spin2: 'H',
    name2: 'source',
    range2: { begin: 0, end: 90, step: 45 }
  }

  editor.populateSettings(settings)
  const output = JSON.parse(editor.prepareOutput()).settings
  assert.equal(output.task, 'scan2d')
  assert.deepEqual(output['task details'], settings['task details'])
})

test('invalid pulse references fail load and save with the offending name', () => {
  const editor = createEditor()
  editor.populatePulseseq(pulseSequence())
  const valid = editor.prepareOutput()
  const badSequence = JSON.parse(valid)
  badSequence.pulseseq.sections.loop.names = ['missing']
  assert.throws(() => editor.prepareInput(JSON.stringify(badSequence)), /loop.*missing/)
  assert.equal(editor.prepareOutput(), valid)

  editor.addSectionToSequence('missing')
  assert.throws(() => editor.prepareOutput(), /unknown section \[missing\]/)
  store.dispatch('pulseseq/deleteNameInSequence', 'missing')

  const cyclic = JSON.parse(valid)
  cyclic.pulseseq.sections.loop.names = ['loop']
  assert.throws(() => editor.prepareInput(JSON.stringify(cyclic)), /Cycle.*\[loop\]/)
  assert.equal(editor.prepareOutput(), valid)

  const missingEmr = JSON.parse(valid)
  delete missingEmr.pulseseq.components.source
  assert.throws(() => editor.prepareInput(JSON.stringify(missingEmr)), /chirp.*source/)
  assert.equal(editor.prepareOutput(), valid)
})

test('renames retain pulse references and deletion protects dependent sections', () => {
  const editor = createEditor()
  editor.populatePulseseq(pulseSequence())
  const getSection = store.getters['pulseseq/getSectionByName']

  assert.throws(() => store.dispatch('pulseseq/deleteEmrByName', 'source'), /used by section \[chirp\]/)
  assert.throws(() => store.dispatch('pulseseq/deleteSectionByName', 'chirp'), /used by section \[loop\]/)

  store.dispatch('pulseseq/updateSection', { ...getSection('loop'), name: 'repeat', previousName: 'loop' })
  store.dispatch('pulseseq/updateSection', { ...getSection('chirp'), name: 'sweep', previousName: 'chirp' })
  store.dispatch('pulseseq/updateEmr', { ...editor.emrs[0], edit: 'edit', index: 0, name: 'transmitter' })
  const output = JSON.parse(editor.prepareOutput()).pulseseq
  assert.deepEqual(output.sequence, ['repeat'])
  assert.deepEqual(output.sections.repeat.names, ['sweep'])
  assert.deepEqual(output.sections.sweep.names, ['transmitter'])

  store.dispatch('pulseseq/deleteSectionByName', 'repeat')
  assert.deepEqual(JSON.parse(editor.prepareOutput()).pulseseq.sequence, [])
})
