import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { NodeAliases } from '@/lib/aliases'

interface AliasState {
  /** kernel node name → display name */
  aliases: NodeAliases
  setAliases: (aliases: NodeAliases) => void
  clear: () => void
}

export const useAliasesStore = create<AliasState>()(
  persist(
    (set) => ({
      aliases: {},
      setAliases: (aliases) => set({ aliases }),
      clear: () => set({ aliases: {} }),
    }),
    { name: 'oneui-aliases', version: 1 },
  ),
)
