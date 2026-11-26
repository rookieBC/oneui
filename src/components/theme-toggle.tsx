import { Monitor, Moon, Sun } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { useThemeStore, type Theme } from '@/stores/theme'

const themeMeta: Record<Theme, { label: string; icon: typeof Sun; next: Theme }> = {
  light: { label: '浅色', icon: Sun, next: 'dark' },
  dark: { label: '深色', icon: Moon, next: 'system' },
  system: { label: '跟随系统', icon: Monitor, next: 'light' },
}

export function ThemeToggle() {
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)
  const { label, icon: Icon, next } = themeMeta[theme]

  return (
    <Tooltip label={`主题：${label} · 点击切换`}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`切换主题（当前：${label}）`}
        onClick={() => setTheme(next)}
      >
        <Icon className="size-4" />
      </Button>
    </Tooltip>
  )
}
