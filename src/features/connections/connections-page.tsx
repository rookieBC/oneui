import { CircleSlash, RefreshCw, Search, Unplug, X } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'

import { ConnectPrompt } from '@/components/connect-prompt'
import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Tooltip } from '@/components/ui/tooltip'
import {
  useCloseAllConnections,
  useCloseConnection,
  useConnectionsQuery,
  useCoreStatus,
  useIsOnline,
} from '@/hooks/use-mihomo'
import { useConnectionsStream, useTrafficStream } from '@/hooks/use-mihomo-streams'
import { cn } from '@/lib/cn'
import { formatBytes, formatSpeed } from '@/lib/format'
import type { Connection } from '@/lib/mihomo/types'

import { ConnectionDetailSheet } from './connection-detail-sheet'
import { ConnectionRow } from './connection-row'
import {
  CONNECTION_GRID,
  CONNECTION_SORT_OPTIONS,
  type ConnectionSort,
  filterConnections,
  type NetworkFilter,
  sumConnections,
} from './connection-utils'
import { VirtualList } from './virtual-list'

const ROW_HEIGHT = 60

const NETWORK_OPTIONS: { value: NetworkFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'tcp', label: 'TCP' },
  { value: 'udp', label: 'UDP' },
]

/** Re-render once a second so the「已持续」column keeps counting. */
function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
  return now
}

export default function ConnectionsPage() {
  const online = useIsOnline()
  const { loading, error } = useCoreStatus()
  const connectionsQuery = useConnectionsQuery()
  const stream = useConnectionsStream(online)
  const traffic = useTrafficStream(online)
  const closeConnection = useCloseConnection()
  const closeAll = useCloseAllConnections()

  const [query, setQuery] = useState('')
  const [network, setNetwork] = useState<NetworkFilter>('all')
  const [sort, setSort] = useState<ConnectionSort>('active')
  const [selected, setSelected] = useState<Connection | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const deferredQuery = useDeferredValue(query)
  const now = useNow()

  // The WebSocket is the source of truth; the query keeps the first paint populated
  // (and covers kernels that never push while idle).
  const snapshot =
    stream.status === 'open' ? stream.snapshot : (connectionsQuery.data ?? stream.snapshot)
  const connections = snapshot.connections

  const visible = useMemo(
    () => filterConnections(connections, { query: deferredQuery, network, sort }),
    [connections, deferredQuery, network, sort],
  )
  const totals = useMemo(() => sumConnections(connections), [connections])
  const filtered = visible.length !== connections.length

  const closeOne = (id: string) => {
    closeConnection.mutate(id, {
      onSuccess: () => setSelected((current) => (current?.id === id ? null : current)),
    })
  }

  if (!online) {
    return <ConnectPrompt error={loading ? undefined : error} />
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <h1 className="sr-only">连接</h1>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div className="flex flex-col gap-2 border-b border-border/60 p-3 sm:flex-row sm:flex-nowrap sm:items-center sm:gap-3 sm:px-4">
          <div className="relative w-full min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索域名、进程、规则、节点"
              aria-label="搜索连接"
              className="h-9 pr-9 pl-9 text-xs"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="清空搜索"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              ariaLabel="连接类型"
              value={network}
              options={NETWORK_OPTIONS}
              onChange={setNetwork}
            />
            <Segmented
              ariaLabel="排序"
              value={sort}
              options={CONNECTION_SORT_OPTIONS}
              onChange={setSort}
            />
            <Tooltip label="断开当前所有连接">
              <Button
                variant="outline"
                size="sm"
                className="ml-auto text-danger hover:bg-danger/10 sm:ml-0"
                disabled={connections.length === 0}
                isLoading={closeAll.isPending}
                onClick={() => setConfirmOpen(true)}
              >
                <Unplug className="size-4" />
                <span className="hidden sm:inline">全部断开</span>
                <span className="sr-only sm:hidden">全部断开</span>
              </Button>
            </Tooltip>
          </div>
        </div>

        <div
          className={cn(
            CONNECTION_GRID,
            'hidden border-b border-border/60 bg-muted/30 py-2 text-2xs tracking-wide text-muted-foreground sm:grid',
          )}
        >
          <span>主机 / 进程</span>
          <span>节点</span>
          <span>规则</span>
          <span className="text-right">流量</span>
          <span />
        </div>

        {connections.length === 0 ? (
          <EmptyState
            icon={<CircleSlash className="size-5" />}
            title="当前没有活动连接"
            description="有流量经过内核时，连接会实时出现在这里。"
            className="m-4 flex-1 border-0 bg-transparent"
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<Search className="size-5" />}
            title="没有匹配的连接"
            description={
              <>
                换个关键词，或
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setNetwork('all')
                  }}
                  className="ml-1 text-primary hover:underline"
                >
                  清除筛选
                </button>
                。
              </>
            }
            className="m-4 flex-1 border-0 bg-transparent"
          />
        ) : (
          <VirtualList
            items={visible}
            rowHeight={ROW_HEIGHT}
            getKey={(connection) => connection.id}
            className="min-h-0 flex-1"
            renderRow={(connection) => (
              <ConnectionRow
                connection={connection}
                now={now}
                closing={closeConnection.isPending && closeConnection.variables === connection.id}
                onOpen={() => setSelected(connection)}
                onClose={() => closeOne(connection.id)}
              />
            )}
          />
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/60 px-4 py-2.5 text-2xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span
              className={cn(
                'size-1.5 rounded-full',
                stream.status === 'open' ? 'bg-success' : 'bg-muted-foreground/50',
              )}
            />
            {stream.status === 'open' ? '实时' : '轮询'}
          </span>
          <span className="tabular-nums">
            {filtered ? `${visible.length} / ${connections.length}` : connections.length} 条连接
          </span>
          <span className="tabular-nums">↓ 合计 {formatBytes(totals.download)}</span>
          <span className="tabular-nums">↑ 合计 {formatBytes(totals.upload)}</span>
          <span className="ml-auto flex items-center gap-1 tabular-nums">
            <RefreshCw className="size-3" />↓ {formatSpeed(traffic.sample.down)} · ↑{' '}
            {formatSpeed(traffic.sample.up)}
          </span>
        </div>
      </div>

      <ConnectionDetailSheet
        connection={selected}
        now={now}
        closing={closeConnection.isPending}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
        onClose={closeOne}
      />

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>断开全部连接？</DialogTitle>
            <DialogDescription>
              当前 {connections.length} 条连接会立即中断，正在进行的下载和视频会重新建连。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              取消
            </Button>
            <Button
              variant="danger"
              isLoading={closeAll.isPending}
              onClick={() => closeAll.mutate(undefined, { onSuccess: () => setConfirmOpen(false) })}
            >
              全部断开
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {closeConnection.isError || closeAll.isError ? (
        <p className="text-2xs text-danger">操作失败，请确认内核仍在运行。</p>
      ) : null}

      <span className="sr-only" aria-live="polite">
        {connections.length} 条活动连接
      </span>
    </div>
  )
}
