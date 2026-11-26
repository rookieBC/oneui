import { ConnectionStatus } from '@/components/connection-status'
import { ThemeToggle } from '@/components/theme-toggle'
import { Sheet } from '@/components/ui/sheet'
import { useUiStore } from '@/stores/ui'

import { NavList } from './nav-list'

export function MobileNav() {
  const open = useUiStore((state) => state.mobileNavOpen)
  const setOpen = useUiStore((state) => state.setMobileNavOpen)

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title="OneUI"
      description="mihomo 控制台"
      className="lg:hidden"
    >
      <NavList className="pt-2" onNavigate={() => setOpen(false)} />
      <div className="flex items-center justify-between gap-2 border-t border-border/70 p-3">
        <ConnectionStatus />
        <ThemeToggle />
      </div>
    </Sheet>
  )
}
