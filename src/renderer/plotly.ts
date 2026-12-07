// Plotly is loaded by a classic <script> in index.html; see electron.vite.config.mts.
interface PlotlyApi {
  react (root: HTMLElement, data: unknown[], layout?: unknown, config?: unknown): Promise<HTMLElement>
  purge (root: HTMLElement): void
  Plots: { resize (root: HTMLElement): void }
}

declare global {
  interface Window { Plotly: PlotlyApi }
}

export default window.Plotly
