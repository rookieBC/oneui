import { describe, expect, it } from 'vitest'

import type { Proxy, ProxyProvider, RuleProvider } from '@/lib/mihomo/types'

import { providerKindLabel, providerNodeStats, providerUsage, vehicleLabel } from './provider-utils'

function proxy(name: string, delay: number, alive = true): Proxy {
  return {
    name,
    type: 'Shadowsocks',
    alive,
    history: delay > 0 ? [{ time: '2026-01-01T00:00:00Z', delay }] : [],
  }
}

const NOW = Date.parse('2026-01-01T12:00:00Z')

function provider(extra: Partial<ProxyProvider> = {}): ProxyProvider {
  return {
    name: '机场订阅',
    type: 'Proxy',
    vehicleType: 'HTTP',
    updatedAt: '2026-01-01T11:00:00Z',
    proxies: [],
    ...extra,
  }
}

describe('providerUsage', () => {
  it('adds upload and download and computes the quota percentage', () => {
    const usage = providerUsage(
      provider({
        subscriptionInfo: {
          Upload: 1_000_000_000,
          Download: 9_000_000_000,
          Total: 20_000_000_000,
          Expire: Math.floor((NOW + 5 * 86_400_000) / 1000),
        },
      }),
      NOW,
    )

    expect(usage).toEqual({
      usedBytes: 10_000_000_000,
      totalBytes: 20_000_000_000,
      percent: 50,
      daysLeft: 5,
      expired: false,
    })
  })

  it('caps the percentage at 100 and flags expired subscriptions', () => {
    const usage = providerUsage(
      provider({
        subscriptionInfo: {
          Download: 30_000_000_000,
          Total: 10_000_000_000,
          Expire: Math.floor((NOW - 86_400_000) / 1000),
        },
      }),
      NOW,
    )

    expect(usage?.percent).toBe(100)
    expect(usage?.expired).toBe(true)
    expect(usage?.daysLeft).toBe(0)
  })

  it('treats a zero total or expire as unlimited', () => {
    const usage = providerUsage(
      provider({ subscriptionInfo: { Download: 5, Total: 0, Expire: 0 } }),
      NOW,
    )
    expect(usage?.totalBytes).toBeUndefined()
    expect(usage?.percent).toBeUndefined()
    expect(usage?.daysLeft).toBeUndefined()
    expect(usage?.expired).toBe(false)
  })

  it('returns undefined without subscription metadata', () => {
    expect(providerUsage(provider(), NOW)).toBeUndefined()
  })
})

describe('providerNodeStats', () => {
  it('counts alive nodes and reports median / fastest latency', () => {
    const stats = providerNodeStats([
      proxy('a', 92),
      proxy('b', 300),
      proxy('c', 180),
      proxy('d', 0),
      proxy('e', 0, false),
    ])

    expect(stats.total).toBe(5)
    expect(stats.alive).toBe(3)
    expect(stats.fastest).toBe(92)
    expect(stats.medianDelay).toBe(180)
  })

  it('reports zeroes for an empty provider', () => {
    expect(providerNodeStats([])).toEqual({
      total: 0,
      alive: 0,
      medianDelay: undefined,
      fastest: undefined,
    })
  })
})

describe('vehicle and behaviour labels', () => {
  it('prefers vehicleType over the provider type', () => {
    expect(vehicleLabel(provider())).toBe('HTTP')
    expect(vehicleLabel({ ...provider(), vehicleType: undefined })).toBe('Proxy')
  })

  it('joins behaviour and vehicle for rule providers', () => {
    const rules: RuleProvider = {
      name: 'geosite',
      type: 'Rule',
      vehicleType: 'HTTP',
      behavior: 'domain',
      updatedAt: '2026-01-01T00:00:00Z',
    }
    expect(providerKindLabel(rules)).toBe('domain · HTTP')
    expect(providerKindLabel({ ...rules, behavior: undefined })).toBe('HTTP')
  })
})
