import { create } from 'zustand'

const DEMO_PARAM = 'demo'

function readDemoFromUrl(): boolean {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).has(DEMO_PARAM)
}

function writeDemoToUrl(active: boolean): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  if (active) url.searchParams.set(DEMO_PARAM, '')
  else url.searchParams.delete(DEMO_PARAM)
  window.history.replaceState(window.history.state, '', url)
}

interface DemoStore {
  /** Demo mode is derived from `?demo` and never persisted. */
  active: boolean
  enable: () => void
  disable: () => void
}

export const useDemoStore = create<DemoStore>()((set) => ({
  active: readDemoFromUrl(),
  enable: () => {
    writeDemoToUrl(true)
    set({ active: true })
  },
  disable: () => {
    writeDemoToUrl(false)
    set({ active: false })
  },
}))
