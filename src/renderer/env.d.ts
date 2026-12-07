/// <reference types="vite/client" />

import type { DesktopApi } from '../shared/desktop-api'

declare global {
  interface Window {
    // Missing when the renderer runs outside Electron (tests, a plain browser).
    dnpsoupDesktop?: DesktopApi
  }
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}

export {}
