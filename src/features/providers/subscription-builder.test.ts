import { describe, expect, it } from 'vitest'

import { buildProviderBlock, providerNameFromUrl } from './subscription-builder'

describe('providerNameFromUrl', () => {
  it('uses the first label of the hostname', () => {
    expect(providerNameFromUrl('https://sub.example.com/get?token=abc')).toBe('sub')
    expect(providerNameFromUrl('https://airport.io/sub')).toBe('airport')
  })

  it('keeps only characters that are safe in a YAML key', () => {
    expect(providerNameFromUrl('https://my-air.port/x')).toBe('my-air')
    // Non-ASCII hosts are punycoded by the URL parser, which is still safe as a key.
    expect(providerNameFromUrl('https://端口.示例.com/x')).toBe('xn--6orp22g')
    expect(providerNameFromUrl('https://a.b/x')).toBe('a')
  })

  it('falls back when the URL is unusable', () => {
    expect(providerNameFromUrl('')).toBe('subscription')
    expect(providerNameFromUrl('not a url')).toBe('subscription')
  })
})

describe('buildProviderBlock', () => {
  it('builds a http provider block with health check', () => {
    const block = buildProviderBlock({ name: 'sub', url: 'https://example.com/x' })
    expect(block).toContain('proxy-providers:')
    expect(block).toContain('  "sub":')
    expect(block).toContain('type: http')
    expect(block).toContain('url: "https://example.com/x"')
    expect(block).toContain('interval: 86400')
    expect(block).toContain('path: ./providers/sub.yaml')
    expect(block).toContain('health-check:')
    expect(block).toContain('url: https://www.gstatic.com/generate_204')
  })

  it('builds a file provider when a local path is given', () => {
    const block = buildProviderBlock({ name: 'local', path: '/etc/mihomo/sub.yaml' })
    expect(block).toContain('type: file')
    expect(block).toContain('path: "/etc/mihomo/sub.yaml"')
    expect(block).not.toContain('type: http')
  })

  it('escapes double quotes in the path', () => {
    const block = buildProviderBlock({ name: 'q', path: '/tmp/a"b.yaml' })
    expect(block).toContain('path: "/tmp/a\\"b.yaml"')
  })

  it('falls back to a placeholder name', () => {
    expect(buildProviderBlock({ name: '  ', url: 'https://x.dev/a' })).toContain('"subscription"')
  })
})
