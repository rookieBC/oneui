import { lastDelay } from '@/features/proxies/proxy-utils'
import type { ConfigSummary, Proxy, ProxyMode, ProxyProvider } from '@/lib/mihomo/types'

export interface GroupLike extends Proxy {
  all: string[]
}

export function isGroupProxy(proxy: Proxy | undefined): proxy is GroupLike {
  return Boolean(proxy?.all && proxy.all.length > 0)
}

/**
 * The group that best represents "which node this machine is actually using".
 *
 * GLOBAL wins in global mode; otherwise the first manual selector (skipping
 * GLOBAL) is what users think of as their main picker.
 */
export function primaryGroup(
  proxies: Record<string, Proxy> | undefined,
  mode: ProxyMode | undefined,
): GroupLike | undefined {
  if (!proxies) return undefined
  const groups = Object.values(proxies).filter(isGroupProxy)
  const global = proxies.GLOBAL && isGroupProxy(proxies.GLOBAL) ? proxies.GLOBAL : undefined

  if (mode === 'global' && global) return global
  const selector = groups.find((group) => group.type === 'Selector' && group.name !== 'GLOBAL')
  return selector ?? global ?? groups[0]
}

/** Groups a user can switch by hand, main picker first. */
export function selectableGroups(proxies: Record<string, Proxy> | undefined): GroupLike[] {
  if (!proxies) return []
  const groups = Object.values(proxies).filter(isGroupProxy)
  const selector = groups.find((group) => group.type === 'Selector' && group.name !== 'GLOBAL')
  return [selector, ...groups.filter((group) => group !== selector)].filter(
    (group): group is GroupLike => Boolean(group?.all?.length),
  )
}

/** Fastest reachable nodes in the group, excluding the current pick. */
export function fastestNodes(
  proxies: Record<string, Proxy> | undefined,
  group: GroupLike | undefined,
  limit = 3,
): Proxy[] {
  if (!proxies || !group) return []
  return group.all
    .map((name) => proxies[name])
    .filter((proxy): proxy is Proxy => Boolean(proxy))
    .filter((proxy) => proxy.name !== group.now && (lastDelay(proxy) ?? 0) > 0)
    .sort((a, b) => (lastDelay(a) ?? Infinity) - (lastDelay(b) ?? Infinity))
    .slice(0, limit)
}

const FLAG_PATTERN = /\p{Regional_Indicator}{2}\uFE0F?/u

/** 节点名开头的旗帜 emoji，用来当卡片的「logo」。 */
export function nodeFlag(name: string | undefined): string | undefined {
  return name?.match(FLAG_PATTERN)?.[0]
}

/** 去掉旗帜后的节点名，避免和 logo 重复。 */
export function stripFlag(name: string | undefined): string | undefined {
  return name?.replace(FLAG_PATTERN, '').trim()
}

export function providerOfNode(
  providers: Record<string, ProxyProvider> | undefined,
  nodeName: string | undefined,
): ProxyProvider | undefined {
  if (!providers || !nodeName) return undefined
  return Object.values(providers).find((provider) =>
    provider.proxies?.some((proxy) => proxy.name === nodeName),
  )
}

export interface SubscriptionUsage {
  usedBytes: number
  totalBytes?: number
  percent?: number
  daysLeft?: number
}

export function subscriptionUsage(
  provider: ProxyProvider | undefined,
): SubscriptionUsage | undefined {
  const info = provider?.subscriptionInfo
  if (!info) return undefined
  const usedBytes = (info.Upload ?? 0) + (info.Download ?? 0)
  const totalBytes = info.Total && info.Total > 0 ? info.Total : undefined
  const daysLeft =
    info.Expire && info.Expire > 0
      ? Math.max(0, Math.ceil((info.Expire * 1000 - Date.now()) / 86_400_000))
      : undefined
  return {
    usedBytes,
    totalBytes,
    percent: totalBytes ? Math.min(100, (usedBytes / totalBytes) * 100) : undefined,
    daysLeft,
  }
}

export interface LanAccess {
  enabled: boolean
  /** What other devices would dial, e.g. `0.0.0.0:7890`. */
  address?: string
  /** LAN clients must supply `user:pass`; false means the port is open to the subnet. */
  authenticated: boolean
}

export function lanAccess(configs: ConfigSummary | undefined): LanAccess {
  const enabled = Boolean(configs?.['allow-lan'])
  const port = configs?.['mixed-port'] ?? configs?.port
  const bind = configs?.['bind-address']
  const host = bind && bind !== '*' ? bind : '0.0.0.0'
  return {
    enabled,
    address: port ? `${host}:${port}` : undefined,
    authenticated: Boolean(configs?.authentication?.length),
  }
}

export function tunEnabled(configs: ConfigSummary | undefined): boolean {
  return Boolean(configs?.tun?.enable)
}

/** Ports the core is actually listening on, in human order. */
export function listeningPorts(
  configs: ConfigSummary | undefined,
): { label: string; port: number }[] {
  if (!configs) return []
  const entries: { label: string; port: number | undefined }[] = [
    { label: '混合', port: configs['mixed-port'] },
    { label: 'HTTP', port: configs.port },
    { label: 'SOCKS', port: configs['socks-port'] },
    { label: '透明', port: configs['redir-port'] ?? configs['tproxy-port'] },
  ]
  return entries
    .filter((entry): entry is { label: string; port: number } => Boolean(entry.port))
    .map((entry) => ({ label: entry.label, port: entry.port }))
}
