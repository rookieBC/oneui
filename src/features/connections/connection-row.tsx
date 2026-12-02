import { X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { aliasName } from '@/lib/aliases'
import { cn } from '@/lib/cn'
import { formatBytes, formatDuration } from '@/lib/format'
import { useAliasesStore } from '@/stores/aliases'
import type { Connection } from '@/lib/mihomo/types'

import {
  CONNECTION_GRID,
  durationOf,
  hostOf,
  networkOf,
  nodeOf,
  processNameOf,
  ruleTextOf,
} from './connection-utils'

interface ConnectionRowProps {
  connection: Connection
  now: number
  closing: boolean
  onOpen: () => void
  onClose: () => void
}

export function ConnectionRow({ connection, now, closing, onOpen, onClose }: ConnectionRowProps) {
  const host = hostOf(connection)
  const network = networkOf(connection)
  const aliases = useAliasesStore((state) => state.aliases)
  const node = aliasName(aliases, nodeOf(connection)) ?? nodeOf(connection)
  const rule = ruleTextOf(connection)
  const duration = formatDuration(durationOf(connection, now))
  const process = processNameOf(connection)

  return (
    <div
      onClick={onOpen}
      className={cn(
        CONNECTION_GRID,
        'h-full border-b border-border/40 transition-colors hover:bg-muted/40',
        'cursor-pointer',
        closing && 'pointer-events-none opacity-40',
      )}
    >
      {/* 真正的可聚焦元素是主机名按钮，行本身只承接鼠标点击。 */}
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onOpen()
        }}
        className="flex min-w-0 flex-col gap-0.5 rounded-md text-left focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-sm font-medium" title={host}>
            {host}
          </span>
          <span className="shrink-0 rounded bg-muted px-1 py-px font-mono text-2xs text-muted-foreground uppercase">
            {network}
          </span>
        </span>
        {/* 移动端没有独立列，节点和流量并进副行；桌面端只看进程与时长。 */}
        <span className="flex min-w-0 items-center gap-1.5 text-2xs text-muted-foreground sm:hidden">
          <span className="truncate">{node}</span>
          <span className="shrink-0 tabular-nums">· ↓ {formatBytes(connection.download)}</span>
        </span>
        <span className="hidden min-w-0 items-center gap-1.5 text-2xs text-muted-foreground sm:flex">
          <span className="truncate">{process}</span>
          <span className="shrink-0 text-muted-foreground/40">·</span>
          <span className="shrink-0 tabular-nums">{duration}</span>
        </span>
      </button>

      <span className="hidden min-w-0 truncate text-xs text-muted-foreground sm:block" title={node}>
        {node}
      </span>

      <span
        className="hidden min-w-0 truncate font-mono text-2xs text-muted-foreground sm:block"
        title={rule}
      >
        {rule}
      </span>

      <span className="hidden text-right font-mono text-2xs leading-tight tabular-nums sm:block">
        <span className="block text-foreground/80">↓ {formatBytes(connection.download)}</span>
        <span className="block text-muted-foreground">↑ {formatBytes(connection.upload)}</span>
      </span>

      <Button
        variant="ghost"
        size="icon-sm"
        className="size-8 justify-self-end text-muted-foreground hover:text-danger"
        aria-label={`关闭 ${host} 的连接`}
        title="关闭此连接"
        disabled={closing}
        onClick={(event) => {
          event.stopPropagation()
          onClose()
        }}
      >
        <X className="size-4" />
      </Button>
    </div>
  )
}
