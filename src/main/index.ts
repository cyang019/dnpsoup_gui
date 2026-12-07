import { app, BrowserWindow } from 'electron'
import path from 'path'
import { registerSimulationHandlers } from './simulation-ipc'

let mainWindow: BrowserWindow | null = null

function createWindow (): void {
  mainWindow = new BrowserWindow({
    height: 780,
    minHeight: 500,
    minWidth: 550,
    useContentSize: true,
    width: 1200,
    backgroundColor: '#edf3fb',
    title: 'DNPSoup',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true
    }
  })

  // electron-vite sets ELECTRON_RENDERER_URL to its dev server in `npm run dev`.
  const devServer = process.env.ELECTRON_RENDERER_URL
  if (!app.isPackaged && devServer) {
    mainWindow.loadURL(devServer)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  registerSimulationHandlers(() => mainWindow)
  createWindow()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow()
  }
})
