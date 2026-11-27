import { Check, Copy, Cpu, Globe2, Network, ShieldCheck } from 'lucide-react'
import { useState } from 'react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Segmented } from '@/components/ui/segmented'
import { Switch } from '@/components/ui/switch'
import {
  useConfigsQuery,
  useCoreStatus,
  useSetAllowLan,
  useSetMode,
  useSetTun,
} from '@/hooks/use-mihomo'
import { cn } from '@/lib/cn'
import { describeError } from '@/lib/mihomo/client'
import type { ProxyMode } from '@/lib/mihomo/types'
import { useDemoStore } from '@/stores/demo'
import { useRuntimeStore } from '@/stores/runtime'

import { lanAccess, listeningPorts, tunEnabled } from './egress'

const ROUTING_OPTIONS: { value: ProxyMode; label: string }[] = [
  { value: 'rule', label: '规则' },
  { value: 'global', label: '全局' },
  { value: 'direct', label: '直连' },
]

const PROXY_OPTIONS = [
  { value: 'normal', label: '普通' },
  { value: 'system', label: '系统' },
  { value: 'tun', label: 'TUN' },
] as const

type ProxyModeKind = (typeof PROXY_OPTIONS)[number]['value']

function PortTile({ label, port }: { label: string; port: number }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(port))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1200)
    } catch {
      // Clipboard is unavailable outside secure contexts; keep the value visible.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      title={`复制 ${label} 端口 ${port}`}
      className={cn(
        'group flex min-w-0 flex-col gap-1 rounded-lg border border-border/60 bg-muted/20 px-2.5 py-2 text-left transition-colors',
        'hover:border-border hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none',
      )}
    >
      <span className="truncate text-2xs text-muted-foreground">{label}</span>
      <span className="flex items-center gap-1 font-mono text-xs tabular-nums">
        <span className="truncate">{port}</span>
        {copied ? (
          <Check className="size-3 shrink-0 text-success" />
        ) : (
          <Copy className="size-3 shrink-0 text-muted-foreground/40 group-hover:text-muted-foreground" />
        )}
      </span>
    </button>
  )
}

export function RuntimeCard({ online }: { online: boolean }) {
  const configsQuery = useConfigsQuery()
  const setMode = useSetMode()
  const setTun = useSetTun()
  const setLan = useSetAllowLan()
  const { version } = useCoreStatus()
  const demo = useDemoStore((state) => state.active)
  const systemProxy = useRuntimeStore((state) => state.systemProxy)
  const setSystemProxy = useRuntimeStore((state) => state.setSystemProxy)

  const configs = configsQuery.data
  const routing = configs?.mode ?? 'rule'
  const tun = tunEnabled(configs)
  const proxyMode: ProxyModeKind = tun ? 'tun' : systemProxy ? 'system' : 'normal'
  const ports = listeningPorts(configs)
  const lan = lanAccess(configs)
  const tunAvailable = Boolean(configs?.tun)
  const systemAvailable = demo

  const changeProxyMode = (next: ProxyModeKind) => {
    if (next === 'normal') {
      if (tun) setTun.mutate(false)
      setSystemProxy(false)
      return
    }
    if (next === 'system') {
      if (tun) setTun.mutate(false)
      setSystemProxy(true)
      return
    }
    setSystemProxy(false)
    setTun.mutate(true)
  }

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-3">
        <CardTitle>运行状态</CardTitle>
        <CardDescription>改完立即生效，不需要重载配置。</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="flex flex-1 items-center gap-3">
          <span className="w-14 shrink-0 text-xs text-muted-foreground">路由</span>
          <Segmented
            ariaLabel="路由模式"
            value={routing}
            options={ROUTING_OPTIONS}
            disabled={!online || setMode.isPending}
            onChange={(mode) => setMode.mutate(mode)}
            className="flex-1"
          />
        </div>

        <div className="flex flex-1 flex-col justify-center gap-1.5">
          <div className="flex items-center gap-3">
            <span className="w-14 shrink-0 text-xs text-muted-foreground">代理</span>
            <Segmented
              ariaLabel="代理方式"
              value={proxyMode}
              options={PROXY_OPTIONS.map((option) => ({
                ...option,
                disabled:
                  !online ||
                  setTun.isPending ||
                  (option.value === 'tun' && !tunAvailable) ||
                  (option.value === 'system' && !systemAvailable),
              }))}
              onChange={changeProxyMode}
              className="flex-1"
            />
          </div>
          <p className="pl-[68px] text-2xs leading-relaxed text-muted-foreground/70">
            {systemAvailable
              ? '系统代理会接管本机所有应用的流量。'
              : '“系统”需桌面客户端接管；TUN 由内核开启，接管全部网卡流量。'}
          </p>
        </div>

        <div className="mt-auto space-y-2.5 border-t border-border/60 pt-4">
          {ports.length > 0 ? (
            <div
              className="grid gap-2"
              style={{ gridTemplateColumns: `repeat(${ports.length}, minmax(0, 1fr))` }}
            >
              {ports.map((entry) => (
                <PortTile key={entry.label} label={entry.label} port={entry.port} />
              ))}
            </div>
          ) : null}

          <label
            htmlFor="allow-lan"
            title={
              lan.enabled && !lan.authenticated
                ? '局域网内设备无需认证即可使用此代理，公共网络下请谨慎开启。'
                : undefined
            }
            className={cn(
              'flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 transition-colors',
              lan.enabled
                ? 'border-primary/40 bg-primary/5'
                : 'border-border/60 bg-muted/20 hover:bg-muted/40',
              (!online || setLan.isPending) && 'cursor-not-allowed opacity-60',
            )}
          >
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-1.5 text-xs font-medium">
                <Network className="size-3.5" />
                局域网访问
                {lan.enabled && !lan.authenticated ? (
                  <span className="rounded bg-warning/15 px-1 py-px text-2xs font-normal text-warning">
                    无认证
                  </span>
                ) : null}
              </span>
              <span className="truncate text-2xs text-muted-foreground">
                {!online
                  ? '内核未连接'
                  : lan.enabled
                    ? `监听 ${lan.address ?? '代理端口'} · ${lan.authenticated ? '需用户名密码' : '同网段设备可接入'}`
                    : '仅本机可连接代理端口'}
              </span>
            </span>
            <Switch
              id="allow-lan"
              checked={lan.enabled}
              disabled={!online || setLan.isPending}
              onCheckedChange={(checked) => setLan.mutate(checked)}
            />
          </label>

          <div className="flex flex-wrap items-center gap-1.5 text-2xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5">
              <Cpu className="size-3" />
              {online && version ? `mihomo ${version}` : 'mihomo —'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5">
              <Globe2 className="size-3" />
              IPv6 {configs?.ipv6 ? '开' : '关'}
            </span>
            {tun ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 text-primary">
                <ShieldCheck className="size-3" />
                TUN {configs?.tun?.stack ?? ''}
              </span>
            ) : null}
          </div>

          {setMode.isError || setTun.isError || setLan.isError ? (
            <p className="text-2xs text-danger">
              {describeError(setMode.error ?? setTun.error ?? setLan.error)}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
