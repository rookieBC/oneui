import { ArrowDownUp, HeartPulse, Layers, Plus, Rss, Sheet as SheetIcon } from 'lucide-react'
import { useMemo, useState } from 'react'

import { ConnectPrompt } from '@/components/connect-prompt'
import { EmptyState } from '@/components/empty-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  useCoreStatus,
  useHealthCheckProxyProvider,
  useIsOnline,
  useProxyProvidersQuery,
  useRuleProvidersQuery,
  useUpdateProxyProvider,
  useUpdateRuleProvider,
} from '@/hooks/use-mihomo'
import { useNow } from '@/hooks/use-now'
import { cn } from '@/lib/cn'
import { formatBytes, formatNumber, formatRelative } from '@/lib/format'
import { copyText } from '@/lib/clipboard'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { buildProviderBlock, providerNameFromUrl } from './subscription-builder'
import type { ProxyProvider, RuleProvider } from '@/lib/mihomo/types'

import { providerKindLabel, providerNodeStats, providerUsage, vehicleLabel } from './provider-utils'

function MetaDot() {
  return <span className="text-muted-foreground/40">·</span>
}

function UsageBar({ percent, danger }: { percent: number; danger: boolean }) {
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
      <span
        className={cn('block h-full rounded-full', danger ? 'bg-danger' : 'bg-primary')}
        style={{ width: `${Math.max(2, Math.min(100, percent))}%` }}
      />
    </span>
  )
}

interface ProxyProviderCardProps {
  provider: ProxyProvider
  now: number
  updating: boolean
  checking: boolean
  onUpdate: () => void
  onHealthCheck: () => void
}

function ProxyProviderCard({
  provider,
  now,
  updating,
  checking,
  onUpdate,
  onHealthCheck,
}: ProxyProviderCardProps) {
  const usage = providerUsage(provider, now)
  const stats = providerNodeStats(provider.proxies)
  const expiringSoon = usage?.daysLeft !== undefined && usage.daysLeft <= 3
  const healthy = stats.total > 0 && stats.alive === stats.total

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border/60 bg-primary/10 text-primary">
              <Rss className="size-4.5" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <span className="truncate text-sm font-semibold">{provider.name}</span>
              <span className="flex items-center gap-1.5 text-2xs text-muted-foreground">
                <Badge variant="outline" className="px-1.5 py-0 text-2xs">
                  {vehicleLabel(provider)}
                </Badge>
                <span className="tabular-nums">{stats.total} 个节点</span>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              isLoading={checking}
              disabled={updating}
              onClick={onHealthCheck}
              aria-label="健康检查"
            >
              {checking ? null : <HeartPulse className="size-3.5" />}
              <span className="hidden sm:inline">健康检查</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              isLoading={updating}
              disabled={checking}
              onClick={onUpdate}
            >
              {updating ? null : <ArrowDownUp className="size-3.5" />}
              更新
            </Button>
          </div>
        </div>

        {usage ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3 text-2xs">
              <span className="font-mono text-muted-foreground tabular-nums">
                {formatBytes(usage.usedBytes)}
                {usage.totalBytes ? ` / ${formatBytes(usage.totalBytes)}` : ''}
              </span>
              {usage.daysLeft !== undefined ? (
                <span
                  className={cn(
                    'shrink-0 tabular-nums',
                    usage.expired
                      ? 'text-danger'
                      : expiringSoon
                        ? 'text-warning'
                        : 'text-muted-foreground',
                  )}
                >
                  {usage.expired ? '已到期' : `剩 ${usage.daysLeft} 天`}
                </span>
              ) : (
                <span className="shrink-0 text-muted-foreground">无到期时间</span>
              )}
            </div>
            {usage.percent !== undefined ? (
              <UsageBar percent={usage.percent} danger={usage.percent > 85} />
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-2xs text-muted-foreground">
          <span>
            更新于 <span className="tabular-nums">{formatRelative(provider.updatedAt, now)}</span>
          </span>
          <MetaDot />
          {stats.alive === 0 && stats.medianDelay === undefined ? (
            // 新建/刚更新的订阅还没测过速，0/65 会让人误以为全挂了。
            <span className="text-muted-foreground tabular-nums">尚未测速</span>
          ) : (
            <span className={cn('tabular-nums', healthy ? 'text-success' : 'text-warning')}>
              可用 {stats.alive}/{stats.total}
            </span>
          )}
          {stats.medianDelay !== undefined ? (
            <>
              <MetaDot />
              <span className="tabular-nums">中位 {stats.medianDelay} ms</span>
            </>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

interface RuleProviderRowProps {
  provider: RuleProvider
  now: number
  updating: boolean
  onUpdate: () => void
}

function RuleProviderRow({ provider, now, updating, onUpdate }: RuleProviderRowProps) {
  return (
    <div className="flex items-center gap-3 border-b border-border/40 px-4 py-3 last:border-b-0">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
        <SheetIcon className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-xs font-medium">{provider.name}</span>
        <span className="flex min-w-0 items-center gap-1.5 text-2xs text-muted-foreground">
          <span className="hidden truncate sm:inline">{providerKindLabel(provider)}</span>
          {provider.ruleCount !== undefined ? (
            <>
              <MetaDot />
              <span className="shrink-0 tabular-nums">{formatNumber(provider.ruleCount)} 条</span>
            </>
          ) : null}
          <MetaDot />
          <span className="shrink-0 tabular-nums">{formatRelative(provider.updatedAt, now)}</span>
        </span>
      </div>
      <Button variant="ghost" size="sm" isLoading={updating} onClick={onUpdate}>
        {updating ? null : <ArrowDownUp className="size-3.5" />}
        更新
      </Button>
    </div>
  )
}

export default function ProvidersPage() {
  const online = useIsOnline()
  const { loading, error } = useCoreStatus()
  const proxyProvidersQuery = useProxyProvidersQuery()
  const ruleProvidersQuery = useRuleProvidersQuery()
  const updateProxy = useUpdateProxyProvider()
  const healthCheck = useHealthCheckProxyProvider()
  const updateRule = useUpdateRuleProvider()

  const [bulkUpdating, setBulkUpdating] = useState(false)
  const [builderOpen, setBuilderOpen] = useState(false)
  const [subscriptionUrl, setSubscriptionUrl] = useState('')
  const [generated, setGenerated] = useState('')
  const [copied, setCopied] = useState(false)
  // Relative timestamps only need minute-level accuracy.
  const now = useNow(30_000)

  const proxyProviders = useMemo(
    () => Object.values(proxyProvidersQuery.data ?? {}),
    [proxyProvidersQuery.data],
  )
  const ruleProviders = useMemo(
    () => Object.values(ruleProvidersQuery.data ?? {}),
    [ruleProvidersQuery.data],
  )

  if (!online) {
    return <ConnectPrompt error={loading ? undefined : error} />
  }

  const updateAll = async () => {
    setBulkUpdating(true)
    try {
      await Promise.allSettled(
        proxyProviders.map((provider) => updateProxy.mutateAsync(provider.name)),
      )
    } finally {
      setBulkUpdating(false)
    }
  }

  const nothing = proxyProviders.length === 0 && ruleProviders.length === 0

  return (
    <>
      <div className="grid flex-1 content-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
        <h1 className="sr-only">订阅</h1>

        {nothing ? (
          <EmptyState
            icon={<Layers className="size-5" />}
            title="没有配置 Provider"
            description="在 mihomo 配置里声明 proxy-providers 或 rule-providers 后，这里会显示流量、到期时间与更新入口。"
          />
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            mihomo 的订阅只能在配置文件里声明（
            <code className="font-mono text-2xs">proxy-providers:</code>）。
            填一个订阅地址，生成对应片段，粘贴进配置并重载即可。
          </p>
          <Button variant="outline" size="sm" onClick={() => setBuilderOpen(true)}>
            <Plus className="size-3.5" />
            添加订阅
          </Button>
        </div>

        {proxyProviders.length > 0 ? (
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <h2 className="text-sm font-semibold">代理订阅</h2>
                <span className="text-2xs text-muted-foreground tabular-nums">
                  {proxyProviders.length} 个 Provider
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                isLoading={bulkUpdating}
                disabled={updateProxy.isPending}
                onClick={() => void updateAll()}
              >
                {bulkUpdating ? null : <ArrowDownUp className="size-3.5" />}
                全部更新
              </Button>
            </div>

            <div className="flex flex-col gap-3">
              {proxyProviders.map((provider) => (
                <ProxyProviderCard
                  key={provider.name}
                  provider={provider}
                  now={now}
                  updating={updateProxy.isPending && updateProxy.variables === provider.name}
                  checking={healthCheck.isPending && healthCheck.variables === provider.name}
                  onUpdate={() => updateProxy.mutate(provider.name)}
                  onHealthCheck={() => healthCheck.mutate(provider.name)}
                />
              ))}
            </div>

            {updateProxy.isError || healthCheck.isError ? (
              <p className="text-2xs text-danger">
                更新失败，请检查订阅地址是否可达，或内核是否仍在运行。
              </p>
            ) : null}
          </section>
        ) : null}

        {ruleProviders.length > 0 ? (
          <section className="flex flex-col gap-3">
            <div className="flex items-baseline gap-2">
              <h2 className="text-sm font-semibold">规则集</h2>
              <span className="text-2xs text-muted-foreground tabular-nums">
                {ruleProviders.length} 个 Provider
              </span>
            </div>
            <Card>
              <CardHeader className="sr-only">
                <CardTitle>规则集 Provider</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {ruleProviders.map((provider) => (
                  <RuleProviderRow
                    key={provider.name}
                    provider={provider}
                    now={now}
                    updating={updateRule.isPending && updateRule.variables === provider.name}
                    onUpdate={() => updateRule.mutate(provider.name)}
                  />
                ))}
              </CardContent>
            </Card>
            {updateRule.isError ? (
              <p className="text-2xs text-danger">规则集更新失败，请稍后重试。</p>
            ) : null}
          </section>
        ) : null}
      </div>

      <Dialog open={builderOpen} onOpenChange={setBuilderOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>添加订阅（生成配置片段）</DialogTitle>
            <DialogDescription>
              输入机场订阅地址后生成一段{' '}
              <code className="font-mono text-2xs">proxy-providers:</code> YAML。复制它并粘贴进
              mihomo 配置文件的顶层，重载后订阅就会出现在这里。
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-2xs text-muted-foreground">订阅地址（或本地路径）</span>
              <Input
                value={subscriptionUrl}
                onChange={(event) => setSubscriptionUrl(event.target.value)}
                placeholder="https://example.com/sub?token=…"
                className="h-9 font-mono text-xs"
                aria-label="订阅地址"
              />
            </label>

            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs text-muted-foreground">
                Provider 名称：
                <code className="font-mono">
                  {providerNameFromUrl(subscriptionUrl) || 'subscription'}
                </code>
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={!subscriptionUrl.trim()}
                onClick={() => {
                  const draft = { name: providerNameFromUrl(subscriptionUrl), url: subscriptionUrl }
                  setGenerated(buildProviderBlock(draft))
                  setCopied(false)
                }}
              >
                生成
              </Button>
            </div>

            {generated ? (
              <>
                <pre className="max-h-56 overflow-auto rounded-lg border border-border/60 bg-muted/20 p-3 font-mono text-2xs text-foreground/85">
                  {generated}
                </pre>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      const ok = await copyText(generated)
                      setCopied(ok)
                    }}
                  >
                    {copied ? '已复制' : '复制片段'}
                  </Button>
                </div>
              </>
            ) : null}
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setBuilderOpen(false)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
