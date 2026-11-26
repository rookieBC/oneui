import { Gauge, LayoutGrid, Rows3, Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'

import { ConnectPrompt } from '@/components/connect-prompt'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import {
  useCoreStatus,
  useGroupDelay,
  useIsOnline,
  useProxiesQuery,
  useSelectProxy,
} from '@/hooks/use-mihomo'
import { cn } from '@/lib/cn'
import { describeError } from '@/lib/mihomo/client'
import type { Proxy } from '@/lib/mihomo/types'
import { useDemoStore } from '@/stores/demo'

import { ProxyGroupCard } from './proxy-group-card'
import { isGroupProxy, sortNodes, type SortMode } from './proxy-utils'

type Layout = 'grid' | 'list'

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: 'default', label: '默认' },
  { value: 'delay', label: '延迟' },
  { value: 'name', label: '名称' },
]

function GroupSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-border/60 bg-card">
      <div className="flex items-center gap-3 border-b border-border/60 px-5 py-4">
        <div className="size-9 rounded-[10px] bg-muted" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-32 rounded bg-muted" />
          <div className="h-2.5 w-48 rounded bg-muted" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="h-11 rounded-[10px] bg-muted/60" />
        ))}
      </div>
    </div>
  )
}

export default function ProxiesPage() {
  const online = useIsOnline()
  const demo = useDemoStore((state) => state.active)
  const { loading, error: statusError } = useCoreStatus()
  const proxiesQuery = useProxiesQuery()
  const selectProxy = useSelectProxy()
  const groupDelay = useGroupDelay()

  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortMode>('default')
  const [layout, setLayout] = useState<Layout>('grid')
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [testingAll, setTestingAll] = useState(false)

  const deferredQuery = useDeferredValue(query)
  const proxies = proxiesQuery.data

  const groups = useMemo(
    () =>
      proxies
        ? Object.values(proxies).filter((proxy): proxy is Proxy & { all: string[] } =>
            isGroupProxy(proxy),
          )
        : [],
    [proxies],
  )

  const nodeCount = useMemo(() => {
    const unique = new Set<string>()
    for (const group of groups) for (const name of group.all) unique.add(name)
    return unique.size
  }, [groups])

  const visibleGroups = useMemo(() => {
    if (!proxies) return []
    const term = deferredQuery.trim().toLowerCase()
    return groups
      .map((group) => {
        const names = term
          ? group.all.filter((name) => name.toLowerCase().includes(term))
          : group.all
        const nodes = names.map(
          (name): Proxy => proxies[name] ?? { name, type: 'Unknown', history: [] },
        )
        return { group, nodes: sortNodes(nodes, sort, (name) => proxies[name]) }
      })
      .filter((entry) => entry.nodes.length > 0)
  }, [groups, proxies, deferredQuery, sort])

  const toggleCollapse = (name: string) => {
    setCollapsed((previous) => {
      const next = new Set(previous)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  const testAll = async () => {
    setTestingAll(true)
    try {
      await Promise.allSettled(groups.map((group) => groupDelay.mutateAsync({ group: group.name })))
    } finally {
      setTestingAll(false)
    }
  }

  const searching = deferredQuery.trim().length > 0
  const headerDescription =
    online && groups.length > 0
      ? `${groups.length} 个分组 · ${nodeCount} 个节点`
      : '浏览代理组与节点，按延迟挑选最快的线路。'

  return (
    <div className="space-y-6">
      <PageHeader
        title="代理"
        description={headerDescription}
        badge={
          demo ? (
            <Badge variant="warning">演示模式</Badge>
          ) : online ? (
            <Badge variant="success">已连接</Badge>
          ) : null
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={testAll}
            isLoading={testingAll}
            disabled={!online || groups.length === 0}
          >
            {testingAll ? null : <Gauge className="size-4" />}
            全部测速
          </Button>
        }
      />

      {!online ? <ConnectPrompt error={loading ? undefined : statusError} /> : null}

      {online ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative sm:max-w-xs sm:flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索节点、分组…"
              className="pl-10"
              aria-label="搜索节点"
            />
          </div>
          <div className="flex items-center justify-between gap-2 sm:ml-auto sm:justify-end">
            <Segmented
              ariaLabel="排序方式"
              value={sort}
              options={SORT_OPTIONS}
              onChange={setSort}
            />
            <div className="flex items-center gap-0.5 rounded-lg border border-border p-0.5">
              {(
                [
                  { value: 'grid', icon: LayoutGrid, label: '网格布局' },
                  { value: 'list', icon: Rows3, label: '列表布局' },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-label={option.label}
                  aria-pressed={layout === option.value}
                  onClick={() => setLayout(option.value)}
                  className={cn(
                    'flex size-8 items-center justify-center rounded-md transition-colors',
                    layout === option.value
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <option.icon className="size-4" />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {selectProxy.isError ? (
        <p className="text-xs text-danger">切换失败：{describeError(selectProxy.error)}</p>
      ) : null}

      {!online ? null : proxiesQuery.isPending ? (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <GroupSkeleton />
          <GroupSkeleton />
        </div>
      ) : proxiesQuery.isError ? (
        <EmptyState
          title="读取代理失败"
          description={describeError(proxiesQuery.error)}
          actions={
            <Button variant="outline" size="sm" onClick={() => void proxiesQuery.refetch()}>
              重试
            </Button>
          }
        />
      ) : visibleGroups.length === 0 ? (
        <EmptyState
          title={searching ? '没有匹配的节点' : '没有可用的代理组'}
          description={
            searching ? `没有名称包含「${deferredQuery.trim()}」的节点。` : '请检查内核配置。'
          }
          actions={
            searching ? (
              <Button variant="outline" size="sm" onClick={() => setQuery('')}>
                清除搜索
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          {visibleGroups.map(({ group, nodes }) => (
            <ProxyGroupCard
              key={group.name}
              group={group}
              nodes={nodes}
              layout={layout}
              collapsed={searching ? false : collapsed.has(group.name)}
              testing={groupDelay.isPending && groupDelay.variables?.group === group.name}
              onToggleCollapse={() => toggleCollapse(group.name)}
              onTest={() => groupDelay.mutate({ group: group.name })}
              onSelect={(name) => selectProxy.mutate({ group: group.name, name })}
              currentProxy={group.now ? proxies?.[group.now] : undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}
