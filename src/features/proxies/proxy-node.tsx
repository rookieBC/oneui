import { aliasName } from '@/lib/aliases'
import { cn } from '@/lib/cn'
import type { Proxy } from '@/lib/mihomo/types'
import { useAliasesStore } from '@/stores/aliases'

import {
  LATENCY_CHIP,
  delayTitle,
  formatDelay,
  isGroupProxy,
  lastDelay,
  latencyTone,
} from './proxy-utils'

interface ProxyNodeProps {
  proxy: Proxy
  selected: boolean
  selectable: boolean
  layout: 'grid' | 'list'
  onSelect?: () => void
}

export function ProxyNode({ proxy, selected, selectable, layout, onSelect }: ProxyNodeProps) {
  const aliases = useAliasesStore((state) => state.aliases)
  const delay = lastDelay(proxy)
  const tone = latencyTone(delay)
  const reference = isGroupProxy(proxy)
  const builtin = proxy.type === 'Direct' ? '直连' : proxy.type.startsWith('Reject') ? '拒绝' : null

  return (
    <button
      type="button"
      disabled={!selectable}
      onClick={onSelect}
      title={`${proxy.type}${proxy.udp ? ' · UDP' : ''}${delay === undefined ? '' : ` · ${delayTitle(delay)}`}`}
      aria-pressed={selected}
      className={cn(
        'group flex min-w-0 items-center gap-2.5 rounded-[10px] border text-left transition-colors',
        layout === 'grid' ? 'h-11 px-3' : 'h-10 px-3',
        selected ? 'border-primary/50 bg-primary/10' : 'border-border/60 bg-muted/30',
        selectable
          ? 'cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none'
          : 'cursor-default',
        selectable && !selected && 'hover:border-border hover:bg-muted',
      )}
    >
      <span
        className={cn('size-2 shrink-0 rounded-full', selected ? 'bg-primary' : 'bg-foreground/20')}
      />
      <span
        className={cn(
          'truncate text-xs',
          selected ? 'font-medium text-primary' : 'text-foreground/85',
        )}
      >
        {aliasName(aliases, proxy.name)}
      </span>
      {reference || builtin ? (
        <span className="ml-auto shrink-0 rounded-md bg-muted px-2 py-1 text-xs leading-none text-muted-foreground/70">
          {reference ? '组' : builtin}
        </span>
      ) : (
        <span
          className={cn(
            'ml-auto shrink-0 rounded-md px-2 py-1 font-mono text-xs leading-none tabular-nums',
            LATENCY_CHIP[tone],
          )}
        >
          {formatDelay(delay)}
        </span>
      )}
    </button>
  )
}
