import { cn } from '@/lib/cn'
import type { Connection } from '@/lib/mihomo/types'

export type ConnectionSort = 'active' | 'download' | 'upload'
export type NetworkFilter = 'all' | 'tcp' | 'udp'

export const CONNECTION_SORT_OPTIONS: { value: ConnectionSort; label: string }[] = [
  { value: 'active', label: '最新' },
  { value: 'download', label: '下载' },
  { value: 'upload', label: '上传' },
]

const NETWORK_LABEL: Record<string, string> = { tcp: 'TCP', udp: 'UDP' }

/** Best available name for the target: sniffed host first, then IP:port. */
export function hostOf(connection: Connection): string {
  const { metadata } = connection
  return (
    metadata.host ??
    metadata.sniffHost ??
    metadata.remoteDestination ??
    (metadata.destinationIP
      ? `${metadata.destinationIP}:${metadata.destinationPort ?? ''}`.replace(/:$/, '')
      : connection.id)
  )
}

export function networkOf(connection: Connection): string {
  const network = connection.metadata.network
  return network ? (NETWORK_LABEL[network] ?? network.toUpperCase()) : 'TCP'
}

/** `/Applications/Safari.app/Contents/MacOS/Safari` → `Safari`; unknown → the raw basename. */
export function processNameOf(connection: Connection): string {
  const path = connection.metadata.processPath
  if (!path) return '未知进程'
  const app = path.match(/\/([^/]+)\.app\//)
  if (app?.[1]) return app[1]
  const parts = path.split('/')
  return parts[parts.length - 1] || path
}

/** Outbound node: the first chain entry (mihomo lists the node first, group last). */
export function nodeOf(connection: Connection): string {
  return connection.chains[0] ?? 'DIRECT'
}

export function groupOf(connection: Connection): string | undefined {
  return connection.chains.length > 1 ? connection.chains[connection.chains.length - 1] : undefined
}

export function ruleTextOf(connection: Connection): string {
  return connection.rulePayload
    ? `${connection.rule}(${connection.rulePayload})`
    : connection.rule || 'Match'
}

export function durationOf(connection: Connection, now: number): number {
  const started = new Date(connection.start).getTime()
  if (Number.isNaN(started)) return 0
  return Math.max(0, Math.round((now - started) / 1000))
}

function haystack(connection: Connection): string {
  const { metadata } = connection
  return [
    hostOf(connection),
    metadata.processPath,
    metadata.destinationIP,
    metadata.sourceIP,
    connection.rule,
    connection.rulePayload,
    connection.chains.join(' '),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

export interface ConnectionFilters {
  query: string
  network: NetworkFilter
  sort: ConnectionSort
}

export function filterConnections(
  connections: Connection[],
  { query, network, sort }: ConnectionFilters,
): Connection[] {
  const needle = query.trim().toLowerCase()
  const filtered = connections.filter((connection) => {
    if (network !== 'all' && (connection.metadata.network ?? 'tcp') !== network) return false
    if (!needle) return true
    return haystack(connection).includes(needle)
  })

  return filtered.sort((a, b) => {
    if (sort === 'download') return b.download - a.download
    if (sort === 'upload') return b.upload - a.upload
    return new Date(b.start).getTime() - new Date(a.start).getTime()
  })
}

export function sumConnections(connections: Connection[]): { download: number; upload: number } {
  let download = 0
  let upload = 0
  for (const connection of connections) {
    download += connection.download
    upload += connection.upload
  }
  return { download, upload }
}

/** Shared column template so the sticky header and the rows stay aligned. */
export const CONNECTION_GRID = cn(
  'grid items-center gap-3 px-4',
  'grid-cols-[minmax(0,1fr)_2rem]',
  'sm:grid-cols-[minmax(0,2.2fr)_minmax(0,1.1fr)_minmax(0,1fr)_6.5rem_2rem] sm:gap-4',
)
