import { describe, expect, it } from 'vitest'

import {
  formatBytes,
  formatDuration,
  formatNumber,
  formatRelative,
  formatSpeed,
  splitUnit,
} from './format'

describe('formatBytes', () => {
  it('keeps bytes as integers', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(512)).toBe('512 B')
  })

  it('uses 1024-based units with one decimal', () => {
    expect(formatBytes(1024)).toBe('1.0 KB')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(1024 ** 3 * 1.25)).toBe('1.3 GB')
  })

  it('treats negative and non-finite values as zero', () => {
    expect(formatBytes(-1)).toBe('0 B')
    expect(formatBytes(Number.NaN)).toBe('0 B')
  })
})

describe('formatSpeed / splitUnit', () => {
  it('appends a per-second suffix', () => {
    expect(formatSpeed(2048)).toBe('2.0 KB/s')
  })

  it('splits the numeric part from the unit', () => {
    expect(splitUnit('2.0 KB/s')).toEqual({ value: '2.0', unit: 'KB/s' })
    expect(splitUnit('512')).toEqual({ value: '512' })
  })
})

describe('formatNumber', () => {
  it('adds thousands separators', () => {
    expect(formatNumber(218704)).toBe('218,704')
    expect(formatNumber(0)).toBe('0')
  })
})

describe('formatDuration', () => {
  it('picks the two most useful units', () => {
    expect(formatDuration(0)).toBe('0 秒')
    expect(formatDuration(59)).toBe('59 秒')
    expect(formatDuration(61)).toBe('1 分 1 秒')
    expect(formatDuration(3661)).toBe('1 小时 1 分')
    expect(formatDuration(90_000)).toBe('1 天 1 小时')
  })

  it('returns a dash for invalid input', () => {
    expect(formatDuration(-5)).toBe('—')
    expect(formatDuration(Number.NaN)).toBe('—')
  })
})

describe('formatRelative', () => {
  const now = Date.parse('2026-01-01T12:00:00Z')
  const ago = (ms: number) => new Date(now - ms).toISOString()

  it('collapses the first ten seconds into 刚刚', () => {
    expect(formatRelative(ago(3_000), now)).toBe('刚刚')
  })

  it('steps through seconds, minutes, hours and days', () => {
    expect(formatRelative(ago(45_000), now)).toBe('45 秒前')
    expect(formatRelative(ago(90_000), now)).toBe('1 分前')
    expect(formatRelative(ago(2 * 3_600_000), now)).toBe('2 小时前')
    expect(formatRelative(ago(3 * 86_400_000), now)).toBe('3 天前')
  })

  it('falls back to a date beyond a month', () => {
    expect(formatRelative(ago(40 * 86_400_000), now)).toMatch(/\d{2}\/\d{2}/)
  })

  it('does not go negative for future timestamps', () => {
    expect(formatRelative(new Date(now + 5_000).toISOString(), now)).toBe('刚刚')
  })
})
