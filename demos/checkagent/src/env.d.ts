import type { Api } from '@shared/tipos'

declare global {
  const __VERSION__: string
  interface Window {
    api: Api
  }
}


