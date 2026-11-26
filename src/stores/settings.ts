import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SettingsState {
  /** External controller address, e.g. `127.0.0.1:9090`. Empty means same origin. */
  endpoint: string
  secret: string
  /** Whether to keep the secret on this device. */
  setConnection: (endpoint: string, secret: string) => void
  reset: () => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      endpoint: '',
      secret: '',
      setConnection: (endpoint, secret) =>
        set({ endpoint: endpoint.trim(), secret: secret.trim() }),
      reset: () => set({ endpoint: '', secret: '' }),
    }),
    {
      name: 'oneui-settings',
      version: 1,
    },
  ),
)
