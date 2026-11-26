import { create } from 'zustand'

export type DialogKind = 'connection' | null

interface UiState {
  dialog: DialogKind
  mobileNavOpen: boolean
  openConnectionDialog: () => void
  closeDialog: () => void
  setMobileNavOpen: (open: boolean) => void
}

/** Ephemeral UI state that should not survive a reload. */
export const useUiStore = create<UiState>()((set) => ({
  dialog: null,
  mobileNavOpen: false,
  openConnectionDialog: () => set({ dialog: 'connection', mobileNavOpen: false }),
  closeDialog: () => set({ dialog: null }),
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
}))
