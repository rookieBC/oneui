import {
  Boxes,
  MousePointerClick,
  Scale,
  ShieldCheck,
  Waypoints,
  Zap,
  type LucideIcon,
} from 'lucide-react'

import type { Proxy } from '@/lib/mihomo/types'

export interface GroupMeta {
  label: string
  icon: LucideIcon
  /** Only Selector groups can be switched manually. */
  selectable: boolean
}

const GROUP_META: Record<string, GroupMeta> = {
  Selector: { label: '手动选择', icon: MousePointerClick, selectable: true },
  URLTest: { label: '自动测速', icon: Zap, selectable: false },
  Fallback: { label: '故障转移', icon: ShieldCheck, selectable: false },
  LoadBalance: { label: '负载均衡', icon: Scale, selectable: false },
  Relay: { label: '链式代理', icon: Waypoints, selectable: false },
}

export function groupMeta(type: string): GroupMeta {
  return GROUP_META[type] ?? { label: type || '未知', icon: Boxes, selectable: false }
}

export function isGroupProxy(proxy: Proxy | undefined): boolean {
  return Boolean(proxy?.all && proxy.all.length > 0)
}

export function lastDelay(proxy: Proxy | undefined): number | undefined {
  const history = proxy?.history
  if (!history?.length) return undefined
  return history[history.length - 1]?.delay
}

export type LatencyTone = 'fast' | 'medium' | 'slow' | 'timeout'

/** 0 / missing means the last test timed out. */
export function latencyTone(delay: number | undefined): LatencyTone {
  if (!delay || delay <= 0) return 'timeout'
  if (delay < 200) return 'fast'
  if (delay < 500) return 'medium'
  return 'slow'
}

export const LATENCY_CHIP: Record<LatencyTone, string> = {
  fast: 'bg-success/10 text-success',
  medium: 'bg-warning/10 text-warning',
  slow: 'bg-danger/10 text-danger',
  timeout: 'bg-muted text-muted-foreground',
}

export const LATENCY_TEXT: Record<LatencyTone, string> = {
  fast: 'text-success',
  medium: 'text-warning',
  slow: 'text-danger',
  timeout: 'text-muted-foreground',
}

/** Compact chip value: the delay in ms, `超时` after a failed test, `—` when never tested. */
export function formatDelay(delay: number | undefined): string {
  if (delay === undefined) return '—'
  return delay > 0 ? String(delay) : '超时'
}

export function delayTitle(delay: number | undefined): string {
  if (delay === undefined) return '尚未测速'
  return delay > 0 ? `延迟 ${delay} ms` : '上次测试超时'
}

export type SortMode = 'default' | 'delay' | 'name'

/** Sort node names for display without mutating the original list. */
export function sortNodes(
  nodes: Proxy[],
  sort: SortMode,
  resolve: (name: string) => Proxy | undefined,
): Proxy[] {
  if (sort === 'default') return nodes
  const sorted = [...nodes]
  if (sort === 'delay') {
    // Timed-out nodes carry delay 0; they belong at the end, not the top.
    const rank = (proxy: Proxy) => {
      const delay = lastDelay(resolve(proxy.name) ?? proxy)
      return delay && delay > 0 ? delay : Number.POSITIVE_INFINITY
    }
    sorted.sort((a, b) => rank(a) - rank(b))
  } else {
    sorted.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
  }
  return sorted
}
