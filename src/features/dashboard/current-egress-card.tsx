import { ArrowUpRight, Gauge, Globe2, MousePointerClick, Rss, Zap } from 'lucide-react'
import { Link } from 'react-router'

import { BrandMark } from '@/components/brand'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  LATENCY_CHIP,
  LATENCY_TEXT,
  delayTitle,
  formatDelay,
  lastDelay,
  type LatencyTone,
  latencyTone,
} from '@/features/proxies/proxy-utils'
import {
  useConfigsQuery,
  useGroupDelay,
  useProxiesQuery,
  useProxyProvidersQuery,
  useSelectProxy,
} from '@/hooks/use-mihomo'
import { aliasName } from '@/lib/aliases'
import { cn } from '@/lib/cn'
import { formatBytes } from '@/lib/format'
import { useAliasesStore } from '@/stores/aliases'

import {
  fastestNodes,
  nodeFlag,
  primaryGroup,
  providerOfNode,
  stripFlag,
  subscriptionUsage,
} from './egress'

/** 五格信号条：把延迟档位画成柱状，避免进度条那种「完成了多少」的误读。 */
const BAR_HEIGHTS = ['h-1', 'h-1.5', 'h-2', 'h-2.5', 'h-3']
const BAR_LEVEL: Record<LatencyTone, number> = { fast: 5, medium: 3, slow: 2, timeout: 0 }

function SignalBars({ tone, online }: { tone: LatencyTone; online: boolean }) {
  const level = online ? BAR_LEVEL[tone] : 0
  return (
    <span aria-hidden className="flex items-end gap-0.5">
      {BAR_HEIGHTS.map((height, index) => (
        <span
          key={height}
          className={cn(
            'w-1 rounded-full',
            height,
            index < level ? cn('bg-current', LATENCY_TEXT[tone]) : 'bg-muted-foreground/25',
          )}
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
  const aliases = useAliasesStore((state) => state.aliases)
  const resolved = aliasName(aliases, currentName)
  const flag = nodeFlag(resolved)
  const displayName = stripFlag(resolved)

  const provider = providerOfNode(providersQuery.data, currentName)
  const usage = subscriptionUsage(provider)
  const alternatives = online ? fastestNodes(proxies, group, 3) : []
  const canTest = online && Boolean(group?.name)

  return (
    <Card className="relative h-full overflow-hidden">
      <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      <span
        aria-hidden
        className="pointer-events-none absolute -top-32 -right-24 size-80 rounded-full bg-primary/10 blur-3xl"
      />

      <CardContent className="relative flex h-full flex-col gap-4 p-6 xl:grid xl:grid-cols-[minmax(0,46%)_minmax(0,1fr)] xl:grid-rows-[1fr_auto] xl:gap-x-8 xl:gap-y-4 xl:p-8">
        {/* 左：大 logo 占位，订阅条挂在同列底部 */}
        <div className="relative hidden flex-col justify-center xl:col-start-1 xl:row-start-1 xl:flex">
          <div className="relative flex flex-col items-center gap-6">
            <BrandMark className="relative size-60" />
            <div className="text-center leading-tight">
              <div className="text-lg font-semibold tracking-tight">OneUI</div>
              <div className="mt-1.5 text-2xs tracking-[0.2em] text-muted-foreground">
                MIHOMO 控制台
              </div>
            </div>
          </div>
        </div>

        {/* 右：状态 + 节点 + 操作 + 订阅 */}
        <div className="flex min-w-0 flex-col justify-center gap-4 xl:col-start-2 xl:row-span-2 xl:justify-between">
          <div className="flex min-w-0 items-center gap-1.5 text-xs">
            <span
              className={cn(
                'size-1.5 shrink-0 rounded-full',
                online ? 'bg-success' : 'bg-muted-foreground/40',
              )}
            />
            <span className={online ? 'font-medium text-foreground/85' : 'text-muted-foreground'}>
              {online ? '已连接' : '未连接'}
            </span>
            <span className="text-muted-foreground/40">·</span>
            <span className="truncate text-muted-foreground">{group?.name ?? '未选择分组'}</span>
            <span className="shrink-0 text-muted-foreground/40">·</span>
            <span className="shrink-0 text-muted-foreground">
              {group?.type === 'Selector' ? '手动' : (group?.type ?? '—')}
            </span>
          </div>

          <button
            type="button"
            onClick={onSwitch}
            disabled={!online}
            className="group -mx-2 flex flex-col items-start gap-3 rounded-xl px-2 py-1 text-left transition-colors enabled:hover:bg-muted/50 disabled:cursor-default"
          >
            <span className="flex w-full min-w-0 items-center gap-3">
              {flag || !online ? (
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-xl border border-border/60 bg-gradient-to-br from-primary/15 via-muted/40 to-transparent xl:hidden"
                >
                  {flag ? (
                    <span className="text-xl leading-none">{flag}</span>
                  ) : (
                    <Globe2 className="size-5 text-muted-foreground" />
                  )}
                </span>
              ) : null}
              <span
                className={cn(
                  'min-w-0 flex-1 truncate text-2xl font-semibold tracking-tight sm:text-3xl xl:text-balance xl:whitespace-normal',
                  online && currentName ? 'text-foreground' : 'text-muted-foreground',
                )}
                title={currentName}
              >
                {online ? (displayName ?? '—') : '未连接内核'}
              </span>
            </span>

            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              {currentNode?.type ? (
                <>
                  <span className="font-medium tracking-wide uppercase">{currentNode.type}</span>
                  <span className="text-muted-foreground/40">·</span>
                </>
              ) : null}
              <span
                className={cn(
                  'font-mono text-sm font-medium tabular-nums',
                  online ? LATENCY_TEXT[tone] : 'text-muted-foreground',
                )}
                title={online ? delayTitle(delay) : undefined}
              >
                {online ? formatDelay(delay) : '—'}
              </span>
              <span className="text-2xs">ms</span>
              <SignalBars tone={tone} online={online} />
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={onSwitch} disabled={!online} className="flex-1">
              <MousePointerClick className="size-4" />
              切换节点
            </Button>
            <Button
              variant="outline"
              className="flex-1"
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
          </div>

          {alternatives.length > 0 ? (
            <div className="border-t border-border/60 pt-4">
              <div className="flex items-center gap-1 text-2xs text-muted-foreground">
                <Zap className="size-3.5" />
                最快
              </div>
              <div className="mt-2 flex flex-col gap-1">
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
                        'flex w-full items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/30 px-2.5 py-1.5 text-xs transition-colors',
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
            </div>
          ) : null}

          <Link
            to="/proxies"
            className="inline-flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            全部代理
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        {provider && online ? (
          <div className="xl:col-start-1 xl:row-start-2">
            <div className="rounded-lg border border-border/60 bg-muted/20 px-3.5 py-3">
              <div className="flex items-center justify-between gap-2 text-2xs">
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
              <div className="mt-2 flex items-center gap-3 text-2xs text-muted-foreground">
                {usage?.percent !== undefined ? (
                  <>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className={cn(
                          'block h-full rounded-full',
                          usage.percent > 85 ? 'bg-danger' : 'bg-primary',
                        )}
                        style={{ width: `${Math.max(2, Math.min(100, usage.percent))}%` }}
                      />
                    </span>
                    <span className="shrink-0 font-mono tabular-nums">
                      {formatBytes(usage.usedBytes)} / {formatBytes(usage.totalBytes ?? 0)}
                    </span>
                  </>
                ) : (
                  <span className="truncate">
                    {/* 本地 / inline provider 通常没有 subscriptionInfo，别假装是 0 B 用量。 */}
                    {usage && usage.usedBytes > 0 ? formatBytes(usage.usedBytes) : '未提供订阅用量'}
                  </span>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
