import { ChevronRight } from 'lucide-react'

import { Brand } from '@/components/brand'
import { StatusDot } from '@/components/status-dot'
import { ThemeToggle } from '@/components/theme-toggle'
import { useCoreStatus } from '@/hooks/use-mihomo'
import { endpointLabel } from '@/lib/mihomo/client'
import { APP_VERSION } from '@/lib/constants'
import { useDemoStore } from '@/stores/demo'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore } from '@/stores/ui'

import { NavList } from './nav-list'

/** Desktop sidebar. Hidden below `lg`, where the drawer takes over. */
export function Sidebar() {
  const { online, loading, version } = useCoreStatus()
  const endpoint = useSettingsStore((state) => state.endpoint)
  const demo = useDemoStore((state) => state.active)
  const openConnectionDialog = useUiStore((state) => state.openConnectionDialog)

  const status = demo || online ? 'online' : loading ? 'loading' : 'offline'
  const statusText = demo ? '演示模式' : loading ? '连接中…' : online ? '已连接' : '未连接'

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[236px] flex-col border-r border-border/70 bg-card/35 backdrop-blur-xl lg:flex">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Brand />
      </div>

      <NavList />

      <div className="shrink-0 border-t border-border/70 p-3">
        <button
          type="button"
          onClick={openConnectionDialog}
          className="w-full rounded-lg border border-border/70 bg-card/60 p-3 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
        >
          <span className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-medium">
              <StatusDot status={status} />
              {statusText}
            </span>
            <ChevronRight className="size-3.5 text-muted-foreground" />
          </span>
          <span className="mt-1.5 block truncate font-mono text-[11px] text-muted-foreground">
            {demo
              ? '本地虚拟内核 · 数据为虚构'
              : online
                ? `${endpointLabel(endpoint)}${version ? ` · ${version}` : ''}`
                : '点击配置控制器'}
          </span>
        </button>

        <div className="mt-2 flex items-center justify-between px-1">
          <span className="font-mono text-[10px] text-muted-foreground/60">v{APP_VERSION}</span>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  )
}
