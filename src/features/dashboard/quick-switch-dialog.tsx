import { Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  LATENCY_CHIP,
  formatDelay,
  groupMeta,
  lastDelay,
  latencyTone,
  sortNodes,
} from '@/features/proxies/proxy-utils'
import { useConfigsQuery, useProxiesQuery, useSelectProxy } from '@/hooks/use-mihomo'
import { aliasName } from '@/lib/aliases'
import { cn } from '@/lib/cn'
import type { Proxy } from '@/lib/mihomo/types'
import { useAliasesStore } from '@/stores/aliases'

import { primaryGroup, selectableGroups } from './egress'

interface QuickSwitchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function QuickSwitchDialog({ open, onOpenChange }: QuickSwitchDialogProps) {
  const proxiesQuery = useProxiesQuery()
  const configsQuery = useConfigsQuery()
  const selectProxy = useSelectProxy()

  const [pickedGroup, setPickedGroup] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)

  const aliases = useAliasesStore((state) => state.aliases)
  const proxies = proxiesQuery.data
  const groups = useMemo(() => selectableGroups(proxies), [proxies])
  const fallback = primaryGroup(proxies, configsQuery.data?.mode)
  const group = groups.find((entry) => entry.name === pickedGroup) ?? fallback ?? groups[0]

  const nodes = useMemo(() => {
    if (!proxies || !group) return []
    const term = deferredQuery.trim().toLowerCase()
    const names = term ? group.all.filter((name) => name.toLowerCase().includes(term)) : group.all
    return sortNodes(
      names.map((name): Proxy => proxies[name] ?? { name, type: 'Unknown', history: [] }),
      'default',
      (name) => proxies[name],
    )
  }, [proxies, group, deferredQuery])

  const choose = (name: string) => {
    if (!group) return
    selectProxy.mutate({ group: group.name, name }, { onSuccess: () => onOpenChange(false) })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl gap-4 p-6">
        <DialogHeader>
          <DialogTitle>切换节点</DialogTitle>
          <DialogDescription>
            选中的节点会立刻用于新建连接；已建立的连接保持原线路。
          </DialogDescription>
        </DialogHeader>

        {groups.length > 1 ? (
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {groups.map((entry) => {
              const Icon = groupMeta(entry.type).icon
              const active = entry.name === group?.name
              return (
                <button
                  key={entry.name}
                  type="button"
                  onClick={() => setPickedGroup(entry.name)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
                    active
                      ? 'border-primary/50 bg-primary/10 text-primary'
                      : 'border-border/60 text-muted-foreground hover:bg-muted',
                  )}
                >
                  <Icon className="size-3.5" />
                  <span className="max-w-[160px] truncate">{entry.name}</span>
                  <span className="font-mono text-2xs tabular-nums opacity-60">
                    {entry.all.length}
                  </span>
                </button>
              )
            })}
          </div>
        ) : null}

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索节点…"
            className="pl-10"
            aria-label="搜索节点"
          />
        </div>

        <div className="-mx-1 max-h-[46vh] overflow-y-auto px-1">
          {nodes.length === 0 ? (
            <p className="px-2 py-10 text-center text-xs text-muted-foreground">没有匹配的节点</p>
          ) : (
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {nodes.map((node) => {
                const selected = node.name === group?.now
                const delay = lastDelay(node)
                const builtin =
                  node.type === 'Direct' ? '直连' : node.type.startsWith('Reject') ? '拒绝' : null
                return (
                  <li key={node.name}>
                    <button
                      type="button"
                      disabled={!group}
                      onClick={() => choose(node.name)}
                      aria-pressed={selected}
                      className={cn(
                        'flex h-10 w-full items-center gap-2.5 rounded-[10px] border px-3 text-left transition-colors',
                        selected
                          ? 'border-primary/50 bg-primary/10'
                          : 'border-border/60 bg-muted/20 hover:bg-muted',
                      )}
                    >
                      <span
                        className={cn(
                          'size-2 shrink-0 rounded-full',
                          selected ? 'bg-primary' : 'bg-foreground/20',
                        )}
                      />
                      <span
                        className={cn(
                          'truncate text-xs',
                          selected ? 'font-medium text-primary' : 'text-foreground/85',
                        )}
                      >
                        {aliasName(aliases, node.name)}
                      </span>
                      <span
                        className={cn(
                          'ml-auto shrink-0 rounded-md px-1.5 py-0.5 font-mono text-2xs tabular-nums',
                          builtin
                            ? 'bg-muted text-muted-foreground/70'
                            : LATENCY_CHIP[latencyTone(delay)],
                        )}
                      >
                        {builtin ?? formatDelay(delay)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-3 text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">
            {nodes.length} / {group?.all.length ?? 0} 个节点
          </span>
          <Link
            to="/proxies"
            onClick={() => onOpenChange(false)}
            className="text-primary hover:underline"
          >
            在代理页查看分组与延迟 →
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  )
}
