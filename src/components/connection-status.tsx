import { cn } from '@/lib/cn'
import { endpointLabel } from '@/lib/mihomo/client'
import { useCoreStatus } from '@/hooks/use-mihomo'
import { useDemoStore } from '@/stores/demo'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore } from '@/stores/ui'

import { StatusDot } from './status-dot'

interface ConnectionStatusProps {
  className?: string
  showVersion?: boolean
}

export function ConnectionStatus({ className, showVersion = false }: ConnectionStatusProps) {
  const { online, loading, version } = useCoreStatus()
  const endpoint = useSettingsStore((state) => state.endpoint)
  const demo = useDemoStore((state) => state.active)
  const openDialog = useUiStore((state) => state.openConnectionDialog)

  const status = demo || online ? 'online' : loading ? 'loading' : 'offline'
  const label = demo
    ? '演示数据'
    : loading
      ? '连接中…'
      : online
        ? endpointLabel(endpoint)
        : '未连接'

  return (
    <button
      type="button"
      onClick={openDialog}
      title={
        demo ? '演示模式 · 本地虚拟内核' : online && version ? `mihomo ${version}` : '点击配置连接'
      }
      className={cn(
        'inline-flex h-7 max-w-[220px] items-center gap-2 rounded-full border border-border/80 bg-card/60 px-2.5 hover:bg-muted',
        'text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground',
        'focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none',
        className,
      )}
    >
      <StatusDot status={status} />
      <span className="truncate font-mono">{label}</span>
      {showVersion && online && version ? (
        <span className="hidden font-mono text-muted-foreground/60 sm:inline">{version}</span>
      ) : null}
    </button>
  )
}
