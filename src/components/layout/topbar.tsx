import { Menu } from 'lucide-react'
import { useEffect } from 'react'
import { useLocation } from 'react-router'

import { navItems } from '@/app/nav'
import { BrandMark } from '@/components/brand'
import { ConnectionStatus } from '@/components/connection-status'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { useUiStore } from '@/stores/ui'

function currentLabel(pathname: string): string {
  const match = [...navItems]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to)))
  return match?.label ?? 'OneUI'
}

export function Topbar() {
  const { pathname } = useLocation()
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen)
  const label = currentLabel(pathname)

  useEffect(() => {
    document.title = label === 'OneUI' ? 'OneUI · mihomo 控制台' : `${label} · OneUI`
  }, [label])

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/70 bg-background/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <Button
        variant="ghost"
        size="icon-sm"
        className="lg:hidden"
        aria-label="打开菜单"
        onClick={() => setMobileNavOpen(true)}
      >
        <Menu className="size-4" />
      </Button>

      <div className="hidden items-center gap-2.5 text-sm lg:flex">
        <span className="text-muted-foreground">控制台</span>
        <span className="text-muted-foreground/40">/</span>
        <span className="font-medium">{label}</span>
      </div>

      <div className="flex items-center gap-2 lg:hidden">
        <BrandMark className="size-6" />
        <span className="text-base font-semibold tracking-tight">OneUI</span>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <ConnectionStatus />
        <ThemeToggle />
      </div>
    </header>
  )
}
