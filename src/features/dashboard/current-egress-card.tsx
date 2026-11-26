import {
  ArrowUpRight,
  ChevronRight,
  Gauge,
  Globe2,
  MousePointerClick,
  Rss,
  Zap,
} from 'lucide-react'
import { Link } from 'react-router'

import { BrandMark } from '@/components/brand'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  LATENCY_CHIP,
  LATENCY_TEXT,
  delayTitle,
  formatDelay,
  lastDelay,
  latencyTone,
  type LatencyTone,
} from '@/features/proxies/proxy-utils'
import {
  useConfigsQuery,
  useGroupDelay,
  useProxiesQuery,
  useProxyProvidersQuery,
  useSelectProxy,
} from '@/hooks/use-mihomo'
import { cn } from '@/lib/cn'
import { formatBytes } from '@/lib/format'

import {
  fastestNodes,
  nodeFlag,
  primaryGroup,
  providerOfNode,
  stripFlag,
  subscriptionUsage,
} from './egress'

const BAR_HEIGHTS = ['h-1', 'h-1.5', 'h-2', 'h-2.5', 'h-3'] as const

/** 5 格信号条：延迟越好亮的格数越多，超时全灭。 */
const BAR_LEVEL: Record<LatencyTone, number> = { fast: 5, medium: 3, slow: 2, timeout: 0 }

function SignalBars({ tone, online }: { tone: LatencyTone; online: boolean }) {
  const level = online ? BAR_LEVEL[tone] : 0

  return (
    <span
      aria-hidden
      className={cn(
        'flex items-end gap-0.5',
        online ? LATENCY_TEXT[tone] : 'text-muted-foreground',
      )}
    >
      {BAR_HEIGHTS.map((height, index) => (
        <span
          key={height}
          className={cn('w-1 rounded-full bg-current', height, index < level ? '' : 'opacity-20')}
        />
      ))}
    </span>
  )
}

interface CurrentEgressCardProps {
  online: boolean
  onSwitch: () => void
}

export function CurrentEgressCard({ online, onSwitch }: CurrentEgressCardProps) {
  const proxiesQuery = useProxiesQuery()
  const providersQuery = useProxyProvidersQuery()
  const configsQuery = useConfigsQuery()
  const groupDelay = useGroupDelay()
  const selectProxy = useSelectProxy()

  const proxies = proxiesQuery.data
  const group = primaryGroup(proxies, configsQuery.data?.mode)
  const currentName = group?.now
  const currentNode = currentName ? proxies?.[currentName] : undefined
  const delay = lastDelay(currentNode)
  const tone = latencyTone(delay)
  const flag = nodeFlag(currentName)
  const displayName = stripFlag(currentName)

  const provider = providerOfNode(providersQuery.data, currentName)
  const usage = subscriptionUsage(provider)
  const alternatives = online ? fastestNodes(proxies, group, 3) : []
  const canTest = online && Boolean(group?.name)

  return (
    <Card className="relative h-full overflow-hidden">
      <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      <span
        aria-hidden
        className="pointer-events-none absolute -top-28 -right-20 size-72 rounded-full bg-primary/10 blur-3xl"
      />

      <CardContent className="relative flex h-full flex-col gap-4 p-6 xl:flex-row xl:gap-6">
        {/* 宽屏左下用品牌标撑住，信息全部收到右栏 */}
        <div className="hidden shrink-0 border-border/60 xl:grid xl:w-32 xl:grid-rows-[1fr_auto] xl:gap-4 xl:border-r xl:pr-6">
          <div className="flex flex-col justify-center gap-3">
            <BrandMark className="size-12" />
            <div className="leading-none">
              <div className="text-lg font-semibold tracking-tight">OneUI</div>
              <div className="mt-2 text-2xs text-muted-foreground">mihomo 控制台</div>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2">
            <span className="text-2xs tracking-widest text-muted-foreground">当前出口</span>
            {online ? (
              <Badge variant="success">已连接</Badge>
            ) : (
              <Badge variant="outline">未连接</Badge>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex items-center justify-between gap-3 xl:hidden">
            <span className="text-xs font-medium tracking-wide text-muted-foreground">
              当前出口
            </span>
            {online ? (
              <Badge variant="success">已连接</Badge>
            ) : (
              <Badge variant="outline">未连接</Badge>
            )}
          </div>

          <div className="flex flex-1 items-center">
            <button
              type="button"
              onClick={onSwitch}
              disabled={!online}
              className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-1 text-left transition-colors enabled:hover:bg-muted/50 disabled:cursor-default sm:gap-4"
            >
              <span
                aria-hidden
                className={cn(
                  'grid size-12 shrink-0 place-items-center rounded-2xl border border-border/60',
                  'bg-gradient-to-br from-primary/15 via-muted/40 to-transparent shadow-sm',
                )}
              >
                {flag ? (
                  <span className="text-2xl leading-none">{flag}</span>
                ) : (
                  <Globe2 className="size-6 text-muted-foreground" />
                )}
              </span>

              <span className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    {group ? <MousePointerClick className="size-3.5 shrink-0" /> : null}
                    <span className="truncate">{group?.name ?? '未选择分组'}</span>
                    <span className="text-muted-foreground/40">·</span>
                    <span className="shrink-0">
                      {group?.type === 'Selector' ? '手动' : (group?.type ?? '—')}
                    </span>
                    {online && group ? (
                      <ChevronRight className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                    ) : null}
                  </span>

                  <span
                    className={cn(
                      'mt-1.5 block truncate text-xl font-semibold tracking-tight sm:text-2xl',
                      online && currentName ? 'text-foreground' : 'text-muted-foreground',
                    )}
                    title={currentName}
                  >
                    {online ? (displayName ?? '—') : '未连接内核'}
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end sm:gap-1 sm:pt-1">
                  <span
                    className={cn(
                      'font-mono text-3xl leading-none font-semibold tabular-nums',
                      online ? LATENCY_TEXT[tone] : 'text-muted-foreground',
                    )}
                    title={online ? delayTitle(delay) : undefined}
                  >
                    {online ? formatDelay(delay) : '—'}
                  </span>
                  <span className="text-2xs text-muted-foreground">
                    {online && delay && delay > 0 ? 'ms · 最近测速' : ''}
                  </span>
                  <SignalBars tone={tone} online={online} />
                </span>
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={onSwitch} disabled={!online}>
              <MousePointerClick className="size-4" />
              切换节点
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!canTest}
              isLoading={groupDelay.isPending}
              onClick={() => {
                if (!group) return
                groupDelay.mutate({ group: group.name })
              }}
            >
              {groupDelay.isPending ? null : <Gauge className="size-4" />}
              重新测速
            </Button>
            <Link
              to="/proxies"
              className="ml-auto inline-flex h-9 items-center gap-1 rounded-[10px] px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              全部代理
              <ArrowUpRight className="size-4" />
            </Link>
          </div>

          {provider && online ? (
            <div className="rounded-lg border border-border/60 bg-muted/20 px-3.5 py-3">
              <div className="flex items-center justify-between gap-3 text-2xs">
                <span className="flex min-w-0 items-center gap-1.5">
                  <Rss className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium text-foreground/85">{provider.name}</span>
                </span>
                {usage?.daysLeft !== undefined ? (
                  <span
                    className={cn(
                      'shrink-0 tabular-nums',
                      usage.daysLeft <= 3 ? 'text-warning' : 'text-muted-foreground',
                    )}
                  >
                    剩 {usage.daysLeft} 天
                  </span>
                ) : null}
              </div>
              <div className="mt-2 flex items-center gap-3">
                {usage?.percent !== undefined ? (
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className={cn(
                        'block h-full rounded-full',
                        usage.percent > 85 ? 'bg-danger' : 'bg-primary',
                      )}
                      style={{ width: `${Math.max(2, Math.min(100, usage.percent))}%` }}
                    />
                  </span>
                ) : null}
                <span className="shrink-0 font-mono text-2xs text-muted-foreground tabular-nums">
                  {formatBytes(usage?.usedBytes ?? 0)}
                  {usage?.totalBytes ? ` / ${formatBytes(usage.totalBytes)}` : ''}
                </span>
              </div>
            </div>
          ) : null}

          {alternatives.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
              <span className="flex items-center gap-1 text-2xs text-muted-foreground">
                <Zap className="size-3.5" />
                最快
              </span>
              {alternatives.map((proxy) => {
                const nodeDelay = lastDelay(proxy)
                return (
                  <button
                    key={proxy.name}
                    type="button"
                    title={`切换到 ${proxy.name} · ${delayTitle(nodeDelay)}`}
                    onClick={() =>
                      group && selectProxy.mutate({ group: group.name, name: proxy.name })
                    }
                    className={cn(
                      'inline-flex max-w-[180px] items-center gap-1.5 rounded-lg border border-border/60 bg-muted/40 py-1 pr-1 pl-2 text-xs transition-colors',
                      'hover:border-border hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none',
                    )}
                  >
                    <span className="truncate text-foreground/85">{proxy.name}</span>
                    <span
                      className={cn(
                        'shrink-0 rounded px-1 py-0.5 font-mono text-2xs tabular-nums',
                        LATENCY_CHIP[latencyTone(nodeDelay)],
                      )}
                    >
                      {formatDelay(nodeDelay)}
                    </span>
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
