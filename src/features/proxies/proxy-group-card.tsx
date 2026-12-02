import { ChevronDown, Gauge, Loader2 } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tooltip } from '@/components/ui/tooltip'
import { aliasName } from '@/lib/aliases'
import { cn } from '@/lib/cn'
import type { Proxy } from '@/lib/mihomo/types'
import { useAliasesStore } from '@/stores/aliases'

import { ProxyNode } from './proxy-node'
import { LATENCY_TEXT, groupMeta, lastDelay, latencyTone } from './proxy-utils'

interface ProxyGroupCardProps {
  group: Proxy
  nodes: Proxy[]
  layout: 'grid' | 'list'
  collapsed: boolean
  testing: boolean
  onToggleCollapse: () => void
  onTest: () => void
  onSelect: (name: string) => void
  currentProxy?: Proxy
}

export function ProxyGroupCard({
  group,
  nodes,
  layout,
  collapsed,
  testing,
  onToggleCollapse,
  onTest,
  onSelect,
  currentProxy,
}: ProxyGroupCardProps) {
  const aliases = useAliasesStore((state) => state.aliases)
  const meta = groupMeta(group.type)
  const Icon = meta.icon
  const currentDelay = lastDelay(currentProxy)

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3.5 border-b border-border/60 px-5 py-4">
        <div
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-[10px]',
            meta.selectable ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
          )}
        >
          <Icon className="size-[18px]" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-sm font-semibold">{group.name}</h2>
            <Badge variant={meta.selectable ? 'primary' : 'neutral'} className="shrink-0">
              {meta.label}
            </Badge>
          </div>
          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            <span className="shrink-0">{meta.selectable ? '当前' : '自动'}</span>
            <span className="truncate font-mono text-foreground/80">
              {aliasName(aliases, group.now) ?? '—'}
            </span>
            {currentDelay ? (
              <span className={cn('shrink-0 font-mono', LATENCY_TEXT[latencyTone(currentDelay)])}>
                {currentDelay} ms
              </span>
            ) : null}
            <span className="shrink-0 text-muted-foreground/40">·</span>
            <span className="shrink-0">{group.all?.length ?? 0} 项</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Tooltip label={meta.selectable ? '测试本组延迟' : '自动测速中，可手动刷新延迟'}>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onTest}
              disabled={testing}
              aria-label={`测试 ${group.name} 延迟`}
            >
              {testing ? <Loader2 className="size-4 animate-spin" /> : <Gauge className="size-4" />}
            </Button>
          </Tooltip>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggleCollapse}
            aria-label={collapsed ? '展开分组' : '收起分组'}
          >
            <ChevronDown
              className={cn('size-[18px] transition-transform', collapsed && '-rotate-90')}
            />
          </Button>
        </div>
      </div>

      {collapsed ? null : (
        <div
          className={cn(
            'p-3',
            layout === 'grid' ? 'grid grid-cols-1 gap-2 sm:grid-cols-2' : 'flex flex-col gap-1',
          )}
        >
          {nodes.map((node) => (
            <ProxyNode
              key={node.name}
              proxy={node}
              layout={layout}
              selectable={meta.selectable}
              selected={node.name === group.now}
              onSelect={() => onSelect(node.name)}
            />
          ))}
        </div>
      )}
    </Card>
  )
}
