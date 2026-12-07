import { app, dialog, ipcMain, shell } from 'electron'
import { existsSync, promises as fs, readFileSync } from 'fs'
import path from 'path'
import { runSimulation } from './simulation-runner'

export function registerSimulationHandlers (getWindow) {
  const userData = app.getPath('userData')
  const runsDirectory = path.join(userData, 'simulation-runs')
  const executableSetting = path.join(userData, 'simulation-executable.txt')
  const executableName = process.platform === 'win32' ? 'dnpsoup_exec.exe' : 'dnpsoup_exec'
  const bundledPath = path.join(process.resourcesPath, 'dnpsoup', executableName)
  const bundledExecutable = existsSync(bundledPath) ? bundledPath : ''
  let activeRun
  let lastResult

  function getExecutable () {
    try {
      return readFileSync(executableSetting, 'utf8') || bundledExecutable
    } catch (error) {
      if (error.code === 'ENOENT') return bundledExecutable
      throw error
    }
  }

  function handle (channel, action) {
    ipcMain.handle(channel, (event, value) => {
      const window = getWindow()
      if (!window || event.sender !== window.webContents) {
        throw new Error('Simulation requests must come from the DNPSoup window.')
      }
      return action(event, value, window)
    })
  }

  handle('configuration:save', async (event, content, window) => {
    if (typeof content !== 'string') throw new Error('Configuration must be serialized JSON.')
    const { filePath } = await dialog.showSaveDialog(window, {})
    if (filePath) await fs.writeFile(filePath, content, 'utf8')
  })
  handle('configuration:open', async (event, value, window) => {
    const { filePaths } = await dialog.showOpenDialog(window, { properties: ['openFile'] })
    const [filePath] = filePaths
    return filePath ? fs.readFile(filePath, 'utf8') : null
  })

  handle('simulation:get-executable', () => ({ executable: getExecutable(), bundledExecutable }))
  handle('simulation:use-bundled-executable', async () => {
    if (!bundledExecutable) throw new Error('This build does not include a DNPSoup executable.')
    try {
      await fs.unlink(executableSetting)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    return bundledExecutable
  })
  handle('simulation:choose-executable', async (event, value, window) => {
    const { filePaths } = await dialog.showOpenDialog(window, {
      title: 'Choose the DNPSoup executable',
      defaultPath: getExecutable() || undefined,
      properties: ['openFile']
    })
    const [executable] = filePaths
    if (!executable) return null
    await fs.mkdir(userData, { recursive: true })
    await fs.writeFile(executableSetting, executable, 'utf8')
    return executable
  })

  handle('simulation:run', async ({ sender }, input) => {
    if (typeof input !== 'string') throw new Error('Simulation input must be serialized JSON.')
    const executable = getExecutable()
    if (!path.isAbsolute(executable)) throw new Error('Choose a DNPSoup executable before running.')
    if (activeRun) throw new Error('A simulation is already running.')
    if (sender.isDestroyed()) throw new Error('The DNPSoup window has closed.')

    const run = runSimulation({
      executable,
      input,
      runsDirectory,
      onLog: text => {
        if (!sender.isDestroyed()) sender.send('simulation:log', text)
      }
    })
    activeRun = run
    const cancel = () => run.cancel()
    sender.once('destroyed', cancel)
    try {
      const result = await run.done
      if (result.status === 'completed') lastResult = result.resultPath
      return result
    } finally {
      sender.removeListener('destroyed', cancel)
      activeRun = null
    }
  })

  handle('simulation:cancel', () => {
    if (activeRun) activeRun.cancel()
  })
  handle('simulation:show-result', () => {
    if (lastResult) shell.showItemInFolder(lastResult)
  })
  async function readResult (resultPath) {
    const text = await fs.readFile(resultPath, 'utf8')
    const directory = path.dirname(resultPath)
    let settings
    if (path.dirname(directory) === runsDirectory && path.basename(resultPath) === 'simulation.result') {
      try {
        const input = await fs.readFile(path.join(directory, 'input.json'), 'utf8')
        settings = JSON.parse(input).settings
      } catch (error) {
        if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error
      }
    }
    return { path: resultPath, text, settings }
  }
  handle('simulation:read-result', () => lastResult ? readResult(lastResult) : null)
  handle('simulation:open-result', async (event, value, window) => {
    const { filePaths } = await dialog.showOpenDialog(window, {
      title: 'Open a DNPSoup result',
      properties: ['openFile'],
      filters: [{ name: 'DNPSoup results', extensions: ['result', 'log', 'txt'] }]
    })
    return filePaths[0] ? readResult(filePaths[0]) : null
  })
  app.on('before-quit', () => {
    if (activeRun) activeRun.cancel()
  })
}
