import type { Proxy, ProxyProvider, RuleProvider } from '@/lib/mihomo/types'

export interface ProviderUsage {
  usedBytes: number
  totalBytes?: number
  percent?: number
  daysLeft?: number
  expired: boolean
}

/** Subscription quota + expiry, tolerant of providers that omit `subscriptionInfo`. */
export function providerUsage(
  provider: ProxyProvider,
  now = Date.now(),
): ProviderUsage | undefined {
  const info = provider.subscriptionInfo
  if (!info) return undefined

  const usedBytes = (info.Upload ?? 0) + (info.Download ?? 0)
  const totalBytes = info.Total && info.Total > 0 ? info.Total : undefined
  // mihomo sends seconds; 0 means "no expiry" for many providers.
  const expireMs = info.Expire && info.Expire > 0 ? info.Expire * 1000 : undefined
  const daysLeft =
    expireMs === undefined ? undefined : Math.max(0, Math.ceil((expireMs - now) / 86_400_000))

  return {
    usedBytes,
    totalBytes,
    percent: totalBytes ? Math.min(100, (usedBytes / totalBytes) * 100) : undefined,
    daysLeft,
    expired: daysLeft !== undefined && daysLeft <= 0,
  }
}

export interface ProviderNodeStats {
  total: number
  alive: number
  medianDelay?: number
  fastest?: number
}

/** Alive count and a rough latency picture for a provider's nodes. */
export function providerNodeStats(proxies: Proxy[]): ProviderNodeStats {
  const delays: number[] = []
  let alive = 0

  for (const proxy of proxies) {
    const delay = proxy.history?.[proxy.history.length - 1]?.delay ?? 0
    if (proxy.alive !== false && delay > 0) alive += 1
    if (delay > 0) delays.push(delay)
  }

  delays.sort((a, b) => a - b)
  return {
    total: proxies.length,
    alive,
    medianDelay: delays.length > 0 ? delays[Math.floor(delays.length / 2)] : undefined,
    fastest: delays[0],
  }
}

/** `HTTP` / `File` / `Inline` — where the provider content comes from. */
export function vehicleLabel(provider: ProxyProvider | RuleProvider): string {
  return provider.vehicleType ?? provider.type
}

export function providerKindLabel(provider: RuleProvider): string {
  return provider.behavior
    ? `${provider.behavior} · ${vehicleLabel(provider)}`
    : vehicleLabel(provider)
}
