import { describe, expect, it } from 'vitest'

import type { Connection } from '@/lib/mihomo/types'

import {
  durationOf,
  filterConnections,
  groupOf,
  hostOf,
  networkOf,
  nodeOf,
  processNameOf,
  ruleTextOf,
  sumConnections,
} from './connection-utils'

function connection(overrides: Partial<Connection> = {}): Connection {
  return {
    id: 'c1',
    metadata: {
      network: 'tcp',
      host: 'api.github.com',
      sourceIP: '127.0.0.1',
      sourcePort: '51000',
      destinationIP: '140.82.112.5',
      destinationPort: '443',
      processPath: '/Applications/Safari.app/Contents/MacOS/Safari',
    },
    upload: 1024,
    download: 4096,
    start: '2026-01-01T00:00:00Z',
    chains: ['🇭🇰 香港 01 | IPLC', '🚀 节点选择'],
    rule: 'GeoSite',
    rulePayload: 'github',
    ...overrides,
  }
}

describe('hostOf', () => {
  it('prefers host, then sniffed host, then IP:port', () => {
    expect(hostOf(connection())).toBe('api.github.com')
    expect(hostOf(connection({ metadata: { sniffHost: 'sniffed.dev' } }))).toBe('sniffed.dev')
    expect(
      hostOf(connection({ metadata: { destinationIP: '1.1.1.1', destinationPort: '443' } })),
    ).toBe('1.1.1.1:443')
  })

  it('falls back to the id when nothing identifies the target', () => {
    expect(hostOf(connection({ metadata: {} }))).toBe('c1')
  })
})

describe('networkOf / nodeOf / groupOf', () => {
  it('labels the transport', () => {
    expect(networkOf(connection())).toBe('TCP')
    expect(networkOf(connection({ metadata: { network: 'udp' } }))).toBe('UDP')
    expect(networkOf(connection({ metadata: {} }))).toBe('TCP')
  })

  it('uses the first chain entry as the outbound node', () => {
    expect(nodeOf(connection())).toBe('🇭🇰 香港 01 | IPLC')
    expect(nodeOf(connection({ chains: [] }))).toBe('DIRECT')
    expect(groupOf(connection())).toBe('🚀 节点选择')
    expect(groupOf(connection({ chains: ['DIRECT'] }))).toBeUndefined()
  })
})

describe('processNameOf', () => {
  it('extracts the app bundle name', () => {
    expect(processNameOf(connection())).toBe('Safari')
    expect(
      processNameOf(
        connection({
          metadata: { processPath: '/Applications/Google Chrome.app/Contents/MacOS/Electron' },
        }),
      ),
    ).toBe('Google Chrome')
  })

  it('falls back to the binary name or a placeholder', () => {
    expect(processNameOf(connection({ metadata: { processPath: '/usr/local/bin/curl' } }))).toBe(
      'curl',
    )
    expect(processNameOf(connection({ metadata: {} }))).toBe('未知进程')
  })
})

describe('ruleTextOf / durationOf', () => {
  it('joins rule and payload', () => {
    expect(ruleTextOf(connection())).toBe('GeoSite(github)')
    expect(ruleTextOf(connection({ rule: 'Match', rulePayload: '' }))).toBe('Match')
  })

  it('measures elapsed seconds, clamping to zero', () => {
    const start = '2026-01-01T00:00:00.000Z'
    expect(durationOf(connection({ start }), Date.parse(start) + 65_000)).toBe(65)
    expect(durationOf(connection({ start }), Date.parse(start) - 5_000)).toBe(0)
    expect(durationOf(connection({ start: 'nope' }), Date.now())).toBe(0)
  })
})

describe('filterConnections', () => {
  const list = [
    connection({
      id: 'a',
      metadata: {
        network: 'tcp',
        host: 'api.github.com',
        processPath: '/Applications/Safari.app/Contents/MacOS/Safari',
      },
      download: 10,
      start: '2026-01-01T00:00:03Z',
      rule: 'GeoSite',
      rulePayload: 'github',
    }),
    connection({
      id: 'b',
      metadata: {
        network: 'udp',
        host: 'youtube.com',
        processPath: '/Applications/Chrome.app/Contents/MacOS/Electron',
      },
      download: 30,
      start: '2026-01-01T00:00:01Z',
      rule: 'GeoSite',
      rulePayload: 'youtube',
    }),
    connection({
      id: 'c',
      metadata: { network: 'tcp', host: 'registry.npmjs.org' },
      download: 20,
      start: '2026-01-01T00:00:02Z',
      rule: 'DomainSuffix',
      rulePayload: 'npmjs.org',
    }),
  ]

  it('matches host, process and rule case-insensitively', () => {
    expect(
      filterConnections(list, { query: 'GITHUB', network: 'all', sort: 'active' }).map((c) => c.id),
    ).toEqual(['a'])
    expect(
      filterConnections(list, { query: 'chrome', network: 'all', sort: 'active' }).map((c) => c.id),
    ).toEqual(['b'])
    expect(
      filterConnections(list, { query: 'geosite', network: 'all', sort: 'active' }).map(
        (c) => c.id,
      ),
    ).toEqual(['a', 'b'])
    expect(
      filterConnections(list, { query: 'npmjs', network: 'all', sort: 'active' }).map((c) => c.id),
    ).toEqual(['c'])
  })

  it('filters by transport', () => {
    expect(
      filterConnections(list, { query: '', network: 'udp', sort: 'active' }).map((c) => c.id),
    ).toEqual(['b'])
  })

  it('sorts by recency, download or upload without mutating the input', () => {
    expect(
      filterConnections(list, { query: '', network: 'all', sort: 'active' }).map((c) => c.id),
    ).toEqual(['a', 'c', 'b'])
    expect(
      filterConnections(list, { query: '', network: 'all', sort: 'download' }).map((c) => c.id),
    ).toEqual(['b', 'c', 'a'])
    expect(list.map((c) => c.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('sumConnections', () => {
  it('adds upload and download totals', () => {
    const list = [connection({ upload: 1, download: 10 }), connection({ upload: 2, download: 20 })]
    expect(sumConnections(list)).toEqual({ upload: 3, download: 30 })
    expect(sumConnections([])).toEqual({ upload: 0, download: 0 })
  })
})
