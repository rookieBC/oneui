import { describe, expect, it } from 'vitest'

import type { ConfigSummary, Proxy, ProxyProvider } from '@/lib/mihomo/types'

import {
  type GroupLike,
  fastestNodes,
  lanAccess,
  listeningPorts,
  nodeFlag,
  primaryGroup,
  providerOfNode,
  selectableGroups,
  stripFlag,
  subscriptionUsage,
  tunEnabled,
} from './egress'

function proxy(name: string, extra: Partial<Proxy> = {}): Proxy {
  return { name, type: 'Shadowsocks', ...extra }
}

function node(name: string, delay: number): Proxy {
  return proxy(name, {
    history: delay > 0 ? [{ time: '2026-01-01T00:00:00Z', delay }] : [],
  })
}

describe('nodeFlag / stripFlag', () => {
  it('pulls the regional-indicator pair out of the name', () => {
    expect(nodeFlag('🇭🇰 香港 01 | IPLC')).toBe('🇭🇰')
    expect(stripFlag('🇭🇰 香港 01 | IPLC')).toBe('香港 01 | IPLC')
  })

  it('returns undefined when there is no flag', () => {
    expect(nodeFlag('DIRECT')).toBeUndefined()
    expect(nodeFlag(undefined)).toBeUndefined()
    expect(stripFlag('DIRECT')).toBe('DIRECT')
  })
})

describe('lanAccess', () => {
  it('reports the dialable address and authentication requirement', () => {
    const configs = {
      'allow-lan': true,
      'bind-address': '*',
      'mixed-port': 7890,
      authentication: ['u:p'],
    } as ConfigSummary

    expect(lanAccess(configs)).toEqual({
      enabled: true,
      address: '0.0.0.0:7890',
      authenticated: true,
    })
  })

  it('keeps an explicit bind address and falls back to the HTTP port', () => {
    const configs = {
      'allow-lan': true,
      'bind-address': '192.168.1.5',
      port: 7891,
    } as ConfigSummary

    expect(lanAccess(configs).address).toBe('192.168.1.5:7891')
    expect(lanAccess(configs).authenticated).toBe(false)
  })

  it('is disabled without configs or allow-lan', () => {
    expect(lanAccess(undefined)).toEqual({
      enabled: false,
      address: undefined,
      authenticated: false,
    })
    expect(lanAccess({ 'allow-lan': false } as ConfigSummary).enabled).toBe(false)
  })
})

describe('listeningPorts', () => {
  it('lists mixed / http / socks / transparent in order', () => {
    const configs = {
      'mixed-port': 7890,
      port: 7891,
      'socks-port': 7892,
      'redir-port': 7893,
    } as ConfigSummary

    expect(listeningPorts(configs)).toEqual([
      { label: '混合', port: 7890 },
      { label: 'HTTP', port: 7891 },
      { label: 'SOCKS', port: 7892 },
      { label: '透明', port: 7893 },
    ])
  })

  it('skips closed ports and prefers redir over tproxy', () => {
    const configs = { 'mixed-port': 7890, 'tproxy-port': 7894 } as ConfigSummary
    expect(listeningPorts(configs)).toEqual([
      { label: '混合', port: 7890 },
      { label: '透明', port: 7894 },
    ])
    expect(listeningPorts(undefined)).toEqual([])
  })
})

describe('tunEnabled', () => {
  it('reads the nested tun flag', () => {
    expect(tunEnabled({ tun: { enable: true } } as ConfigSummary)).toBe(true)
    expect(tunEnabled({ tun: { enable: false } } as ConfigSummary)).toBe(false)
    expect(tunEnabled(undefined)).toBe(false)
  })
})

describe('primaryGroup', () => {
  const proxies = {
    GLOBAL: proxy('GLOBAL', { type: 'Selector', all: ['a', 'b'], now: 'a' }),
    '🚀 节点选择': proxy('🚀 节点选择', { type: 'Selector', all: ['a', 'b'], now: 'b' }),
    '♻️ 自动选择': proxy('♻️ 自动选择', { type: 'URLTest', all: ['a', 'b'], now: 'a' }),
  }

  it('prefers GLOBAL only in global mode', () => {
    expect(primaryGroup(proxies, 'global')?.name).toBe('GLOBAL')
    expect(primaryGroup(proxies, 'rule')?.name).toBe('🚀 节点选择')
  })

  it('falls back to the first group and tolerates missing data', () => {
    expect(primaryGroup({ '♻️ 自动选择': proxies['♻️ 自动选择'] }, 'rule')?.name).toBe(
      '♻️ 自动选择',
    )
    expect(primaryGroup(undefined, 'rule')).toBeUndefined()
  })
})

describe('selectableGroups', () => {
  it('puts the main selector first and keeps other groups after it', () => {
    const proxies = {
      '♻️ 自动选择': proxy('♻️ 自动选择', { type: 'URLTest', all: ['a'], now: 'a' }),
      '🚀 节点选择': proxy('🚀 节点选择', { type: 'Selector', all: ['a'], now: 'a' }),
    }
    expect(selectableGroups(proxies).map((group) => group.name)).toEqual([
      '🚀 节点选择',
      '♻️ 自动选择',
    ])
  })

  it('returns an empty list without proxies', () => {
    expect(selectableGroups(undefined)).toEqual([])
  })
})

describe('fastestNodes', () => {
  const group = proxy('🚀 节点选择', {
    type: 'Selector',
    all: ['香港 01', '香港 02', '东京 01', '超时节点'],
    now: '香港 01',
  }) as GroupLike
  const proxies = {
    '香港 01': node('香港 01', 92),
    '香港 02': node('香港 02', 128),
    '东京 01': node('东京 01', 156),
    超时节点: node('超时节点', 0),
  }

  it('skips the current pick and timed-out nodes, sorted by delay', () => {
    expect(fastestNodes(proxies, group).map((item) => item.name)).toEqual(['香港 02', '东京 01'])
  })

  it('honours the limit and tolerates missing groups', () => {
    expect(fastestNodes(proxies, group, 1)).toHaveLength(1)
    expect(fastestNodes(undefined, group)).toEqual([])
    expect(fastestNodes(proxies, undefined)).toEqual([])
  })
})

describe('providerOfNode / subscriptionUsage', () => {
  const provider: ProxyProvider = {
    name: '机场订阅',
    type: 'Proxy',
    vehicleType: 'HTTP',
    updatedAt: '2026-01-01T00:00:00Z',
    proxies: [proxy('香港 01')],
    subscriptionInfo: {
      Upload: 1_000_000_000,
      Download: 3_000_000_000,
      Total: 10_000_000_000,
      Expire: Math.floor((Date.now() + 3 * 86_400_000) / 1000),
    },
  }
  const providers = { [provider.name]: provider }

  it('finds the provider that owns a node', () => {
    expect(providerOfNode(providers, '香港 01')?.name).toBe('机场订阅')
    expect(providerOfNode(providers, 'DIRECT')).toBeUndefined()
    expect(providerOfNode(undefined, '香港 01')).toBeUndefined()
  })

  it('combines upload and download into used bytes', () => {
    const usage = subscriptionUsage(provider)
    expect(usage?.usedBytes).toBe(4_000_000_000)
    expect(usage?.totalBytes).toBe(10_000_000_000)
    expect(usage?.percent).toBeCloseTo(40)
    expect(usage?.daysLeft).toBeGreaterThanOrEqual(2)
  })

  it('omits percent and days for unlimited or missing info', () => {
    expect(subscriptionUsage(undefined)).toBeUndefined()
    const unlimited: ProxyProvider = {
      ...provider,
      subscriptionInfo: { Upload: 1, Download: 1, Total: 0, Expire: 0 },
    }
    expect(subscriptionUsage(unlimited)).toMatchObject({ usedBytes: 2 })
    expect(subscriptionUsage(unlimited)?.percent).toBeUndefined()
    expect(subscriptionUsage(unlimited)?.daysLeft).toBeUndefined()
  })
})
