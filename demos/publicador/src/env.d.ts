import type { Api } from '@shared/tipos'

declare global {
  interface Window {
    api: Api
  }
  const __VERSION__: string
}
