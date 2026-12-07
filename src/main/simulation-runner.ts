import { spawn } from 'child_process'
import type { ChildProcess } from 'child_process'
import { constants, promises as fs } from 'fs'
import path from 'path'
import type { RunResult } from '../shared/desktop-api'

export interface RunOptions {
  executable: string
  input: string
  runsDirectory: string
  onLog: (text: string) => void
}

export interface Run {
  done: Promise<RunResult>
  cancel (): void
}

export function runSimulation ({ executable, input, runsDirectory, onLog }: RunOptions): Run {
  let child: ChildProcess | undefined
  let cancelled = false
  let killTimer: ReturnType<typeof setTimeout> | undefined

  const done = (async (): Promise<RunResult> => {
    try {
      await fs.access(executable, constants.X_OK)
    } catch {
      throw new Error(`Cannot execute [${executable}]. Choose an executable DNPSoup binary.`)
    }

    await fs.mkdir(runsDirectory, { recursive: true })
    const directory = await fs.mkdtemp(path.join(runsDirectory, 'run-'))
    const inputPath = path.join(directory, 'input.json')
    const resultPath = path.join(directory, 'simulation.result')
    await fs.writeFile(inputPath, input, 'utf8')
    if (cancelled) return { status: 'cancelled' }

    let stdoutTail = ''
    let stderrTail = ''
    const { code, signal } = await new Promise<{ code: number | null, signal: NodeJS.Signals | null }>((resolve, reject) => {
      const proc = spawn(executable, [inputPath, resultPath], {
        cwd: directory,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true
      })
      child = proc
      proc.stdout.setEncoding('utf8').on('data', (text: string) => {
        stdoutTail = (stdoutTail + text).slice(-8192)
        onLog(text)
      })
      proc.stderr.setEncoding('utf8').on('data', (text: string) => {
        stderrTail = (stderrTail + text).slice(-8192)
        onLog(text)
      })
      proc.once('error', reject)
      proc.once('close', (code, signal) => resolve({ code, signal }))
    })

    if (cancelled) return { status: 'cancelled' }
    if (code !== 0) {
      // Older DNPSoup versions print the error as their final stdout line.
      const stderr = stderrTail.trim().split(/\r?\n/).slice(-4).join('\n')
      const lastOutputLine = stdoutTail.trim().split(/\r?\n/).pop()
      const error = signal
        ? `Simulator stopped with ${signal}.`
        : stderr || lastOutputLine || `Simulator exited with code ${code} without a diagnostic.`
      return { status: 'failed', error }
    }

    try {
      const result = await fs.stat(resultPath)
      if (result.isFile() && result.size > 0) return { status: 'completed', resultPath }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    return { status: 'failed', error: 'The simulator exited without writing a result.' }
  })().catch((error: Error): RunResult => {
    if (cancelled) return { status: 'cancelled' }
    return { status: 'failed', error: error.message }
  }).finally(() => clearTimeout(killTimer))

  return {
    done,
    cancel () {
      if (cancelled) return
      cancelled = true
      if (child && child.exitCode === null && child.signalCode === null && child.kill()) {
        const running = child
        killTimer = setTimeout(() => running.kill('SIGKILL'), 2000)
      }
    }
  }
}
