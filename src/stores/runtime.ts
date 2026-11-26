import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * Client-side runtime switches that the mihomo API cannot describe.
 *
 * `systemProxy` is owned by the OS / a desktop shell, not by the core, so the web
 * UI only remembers the last known intent. TUN, by contrast, is a real core flag
 * (`PATCH /configs { tun: { enable } }`) and lives in the configs query.
 */
interface RuntimeState {
  systemProxy: boolean
  setSystemProxy: (enabled: boolean) => void
}

export const useRuntimeStore = create<RuntimeState>()(
  persist(
    (set) => ({
      systemProxy: false,
      setSystemProxy: (enabled) => set({ systemProxy: enabled }),
    }),
    { name: 'oneui-runtime', version: 1 },
  ),
)
