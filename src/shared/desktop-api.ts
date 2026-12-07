// The bridge the preload script exposes to the renderer as `window.dnpsoupDesktop`.

export type RunStatus = 'completed' | 'failed' | 'cancelled'

export interface RunResult {
  status: RunStatus
  resultPath?: string
  error?: string
}

export interface ExecutableInfo {
  executable: string
  bundledExecutable: string
}

export interface ResultFile {
  path: string
  text: string
  // The settings of the run that wrote the result, when the GUI ran it.
  settings?: Record<string, unknown>
}

export interface DesktopApi {
  saveConfiguration (content: string): Promise<void>
  openConfiguration (): Promise<string | null>
  getExecutable (): Promise<ExecutableInfo>
  chooseExecutable (): Promise<string | null>
  useBundledExecutable (): Promise<string>
  runSimulation (input: string): Promise<RunResult>
  cancelSimulation (): Promise<void>
  showResult (): Promise<void>
  readResult (): Promise<ResultFile | null>
  openResult (): Promise<ResultFile | null>
  onSimulationLog (callback: (text: string) => void): () => void
}
