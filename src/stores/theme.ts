import { create } from 'zustand'

export type Theme = 'light' | 'dark' | 'system'

export const THEME_STORAGE_KEY = 'oneui-theme'

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

function readStoredTheme(): Theme {
  if (typeof localStorage === 'undefined') return 'system'
  const value = localStorage.getItem(THEME_STORAGE_KEY)
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system'
}

/** Whether the given theme should render dark. */
export function isDarkTheme(theme: Theme): boolean {
  if (theme === 'dark') return true
  if (theme === 'light') return false
  return typeof window !== 'undefined'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : true
}

/** Apply a theme to the document. Kept outside React so dialogs/portals stay in sync. */
export function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return
  const dark = isDarkTheme(theme)
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
}

export const useThemeStore = create<ThemeState>()((set) => ({
  theme: readStoredTheme(),
  setTheme: (theme) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Storage can be unavailable in private mode; the theme still applies.
    }
    applyTheme(theme)
    set({ theme })
  },
}))
