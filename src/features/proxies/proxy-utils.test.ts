import { describe, expect, it } from 'vitest'

import type { Proxy } from '@/lib/mihomo/types'

import {
  delayTitle,
  formatDelay,
  groupMeta,
  isGroupProxy,
  lastDelay,
  latencyTone,
  sortNodes,
} from './proxy-utils'

function node(name: string, delay?: number): Proxy {
  return {
    name,
    type: 'Shadowsocks',
    history: delay === undefined ? [] : [{ time: '2026-01-01T00:00:00Z', delay }],
  }
}

describe('latencyTone', () => {
  it('buckets delays into fast / medium / slow / timeout', () => {
    expect(latencyTone(99)).toBe('fast')
    expect(latencyTone(199)).toBe('fast')
    expect(latencyTone(200)).toBe('medium')
    expect(latencyTone(499)).toBe('medium')
    expect(latencyTone(500)).toBe('slow')
    expect(latencyTone(0)).toBe('timeout')
    expect(latencyTone(undefined)).toBe('timeout')
  })
})

describe('formatDelay / delayTitle', () => {
  it('prints the value in ms or a timeout label', () => {
    expect(formatDelay(92)).toBe('92')
    expect(formatDelay(0)).toBe('超时')
    expect(formatDelay(undefined)).toBe('—')
    expect(delayTitle(92)).toBe('延迟 92 ms')
    expect(delayTitle(0)).toBe('上次测试超时')
    expect(delayTitle(undefined)).toBe('尚未测速')
  })
})

describe('lastDelay', () => {
  it('reads the newest history sample', () => {
    const proxy: Proxy = {
      name: 'a',
      type: 'Shadowsocks',
      history: [
        { time: '2026-01-01T00:00:00Z', delay: 300 },
        { time: '2026-01-01T00:01:00Z', delay: 120 },
      ],
    }
    expect(lastDelay(proxy)).toBe(120)
    expect(lastDelay(node('empty'))).toBeUndefined()
    expect(lastDelay(undefined)).toBeUndefined()
  })
})

describe('isGroupProxy / groupMeta', () => {
  it('detects groups by their member list', () => {
    expect(isGroupProxy({ ...node('g'), all: ['a'], now: 'a' })).toBe(true)
    expect(isGroupProxy(node('a'))).toBe(false)
    expect(isGroupProxy(undefined)).toBe(false)
  })

  it('maps known group types and falls back to the raw type', () => {
    expect(groupMeta('Selector')).toMatchObject({ label: '手动选择', selectable: true })
    expect(groupMeta('URLTest')).toMatchObject({ label: '自动测速', selectable: false })
    expect(groupMeta('Weird')).toMatchObject({ label: 'Weird', selectable: false })
    expect(groupMeta('')).toMatchObject({ label: '未知' })
  })
})

describe('sortNodes', () => {
  const nodes = [node('🇭🇰 香港 02', 180), node('🇭🇰 香港 01', 92), node('🇦🇺 悉尼 01', 0)]
  const resolve = (name: string) => nodes.find((item) => item.name === name)

  it('keeps the original order in default mode', () => {
    expect(sortNodes(nodes, 'default', resolve).map((item) => item.name)).toEqual([
      '🇭🇰 香港 02',
      '🇭🇰 香港 01',
      '🇦🇺 悉尼 01',
    ])
  })

  it('sorts timed-out nodes last in delay mode', () => {
    expect(sortNodes(nodes, 'delay', resolve).map((item) => item.name)).toEqual([
      '🇭🇰 香港 01',
      '🇭🇰 香港 02',
      '🇦🇺 悉尼 01',
    ])
  })

  it('sorts by name and never mutates the input', () => {
    const sorted = sortNodes(nodes, 'name', resolve)
    expect(sorted).not.toBe(nodes)
    expect(nodes.map((item) => item.name)).toEqual(['🇭🇰 香港 02', '🇭🇰 香港 01', '🇦🇺 悉尼 01'])
    expect(sorted).toHaveLength(3)
  })
})
