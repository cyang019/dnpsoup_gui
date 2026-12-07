import { contextBridge, ipcRenderer } from 'electron'
import type { IpcRendererEvent } from 'electron'
import type { DesktopApi } from '../shared/desktop-api'

const api: DesktopApi = {
  saveConfiguration: content => ipcRenderer.invoke('configuration:save', content),
  openConfiguration: () => ipcRenderer.invoke('configuration:open'),
  getExecutable: () => ipcRenderer.invoke('simulation:get-executable'),
  chooseExecutable: () => ipcRenderer.invoke('simulation:choose-executable'),
  useBundledExecutable: () => ipcRenderer.invoke('simulation:use-bundled-executable'),
  runSimulation: input => ipcRenderer.invoke('simulation:run', input),
  cancelSimulation: () => ipcRenderer.invoke('simulation:cancel'),
  showResult: () => ipcRenderer.invoke('simulation:show-result'),
  readResult: () => ipcRenderer.invoke('simulation:read-result'),
  openResult: () => ipcRenderer.invoke('simulation:open-result'),
  onSimulationLog: callback => {
    const onLog = (_event: IpcRendererEvent, text: string) => callback(text)
    ipcRenderer.on('simulation:log', onLog)
    return () => ipcRenderer.removeListener('simulation:log', onLog)
  }
}

contextBridge.exposeInMainWorld('dnpsoupDesktop', api)
