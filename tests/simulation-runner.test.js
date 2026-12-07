const assert = require('assert/strict')
const { promises: fs } = require('fs')
const os = require('os')
const path = require('path')
const test = require('node:test')

process.env.BABEL_DISABLE_CACHE = '1'
require('babel-register')({ babelrc: false, presets: [['env', { targets: { node: 'current' } }]] })
const { runSimulation } = require('../src/main/simulation-runner')

const shellTest = { skip: process.platform === 'win32' }
const input = '{"spinsys":{},"pulseseq":{},"settings":{}}'

async function withSimulator (script, check) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'simulation runner '))
  try {
    const executable = path.join(root, 'simulator stub')
    await fs.writeFile(executable, '#!/bin/sh\n' + script + '\n', { mode: 0o700 })
    await check({ executable, runsDirectory: path.join(root, 'runs'), input })
  } finally {
    await fs.rm(root, { recursive: true, force: true })
  }
}

test('passes separate paths, streams output, and isolates runs', shellTest, () =>
  withSimulator('cp "$1" "$2"; echo running; echo diagnostic >&2', async options => {
    let log = ''
    const run = runSimulation({ ...options, onLog: text => { log += text } })
    const result = await run.done

    assert.equal(result.status, 'completed')
    assert.match(log, /running/)
    assert.match(log, /diagnostic/)
    assert.equal(await fs.readFile(result.resultPath, 'utf8'), input)
    const second = await runSimulation({ ...options, onLog () {} }).done
    assert.equal(second.status, 'completed')
    assert.notEqual(path.dirname(result.resultPath), path.dirname(second.resultPath))
  }))

test('reports the final stdout diagnostic even if a result file exists', shellTest, () =>
  withSimulator('cp "$1" "$2"; echo "task: Default"; echo "Accepted tasks: Intensity"; exit 1', async options => {
    let log = ''
    const result = await runSimulation({ ...options, onLog: text => { log += text } }).done

    assert.deepEqual(result, { status: 'failed', error: 'Accepted tasks: Intensity' })
    assert.match(log, /task: Default/)
    assert.match(log, /Accepted tasks: Intensity/)
  }))

test('prefers the stderr diagnostic over stdout progress', shellTest, () =>
  withSimulator('echo "running"; echo "Unknown section" >&2; echo "Details" >&2; exit 1', async options => {
    const result = await runSimulation({ ...options, onLog () {} }).done
    assert.deepEqual(result, { status: 'failed', error: 'Unknown section\nDetails' })
  }))

test('reports the exit code when the simulator provides no diagnostic', shellTest, () =>
  withSimulator('exit 1', async options => {
    const result = await runSimulation({ ...options, onLog () {} }).done
    assert.deepEqual(result, { status: 'failed', error: 'Simulator exited with code 1 without a diagnostic.' })
  }))

test('reports failure if a zero exit produces no result', shellTest, () =>
  withSimulator('exit 0', async options => {
    const result = await runSimulation({ ...options, onLog () {} }).done
    assert.deepEqual(result, { status: 'failed', error: 'The simulator exited without writing a result.' })
  }))

test('cancels a running simulator', { ...shellTest, timeout: 5000 }, () =>
  withSimulator('echo started; exec sleep 30', async options => {
    const run = runSimulation({ ...options, onLog: () => run.cancel() })
    assert.deepEqual(await run.done, { status: 'cancelled' })
  }))
