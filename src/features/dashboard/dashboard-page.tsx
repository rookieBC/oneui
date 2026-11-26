import { useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Cpu, Link2, RefreshCw } from 'lucide-react'

import { ConnectPrompt } from '@/components/connect-prompt'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { mihomoKeys, useConnectionsQuery, useCoreStatus, useIsOnline } from '@/hooks/use-mihomo'
import { useMemoryStream, useTrafficStream } from '@/hooks/use-mihomo-streams'
import { useDemoStore } from '@/stores/demo'
import { formatBytes, formatNumber, formatSpeed, splitUnit } from '@/lib/format'

import { ModeCard } from './mode-card'
import { StatCard } from './stat-card'
import { SystemCard } from './system-card'
import { TrafficChart } from './traffic-chart'

export default function DashboardPage() {
  const online = useIsOnline()
  const demo = useDemoStore((state) => state.active)
  const { loading, error } = useCoreStatus()
  const traffic = useTrafficStream(online)
  const memory = useMemoryStream(online)
  const connections = useConnectionsQuery()
  const queryClient = useQueryClient()

  const download = splitUnit(formatSpeed(traffic.sample.down))
  const upload = splitUnit(formatSpeed(traffic.sample.up))
  const memoryUsage = splitUnit(formatBytes(memory.sample.inuse))
  const memoryLimit = memory.sample.oslimit
  const connectionCount = connections.data?.connections.length

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: mihomoKeys.all })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="概览"
        description="实时掌握内核状态、流量与运行模式。"
        badge={
          demo ? (
            <Badge variant="warning">演示模式</Badge>
          ) : online ? (
            <Badge variant="success">运行中</Badge>
          ) : loading ? (
            <Badge variant="warning">连接中</Badge>
          ) : (
            <Badge variant="outline">未连接</Badge>
          )
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={refreshAll}>
              <RefreshCw className="size-3.5" />
              刷新
            </Button>
          </>
        }
      />

      {!online ? <ConnectPrompt error={loading ? undefined : error} /> : null}

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="下载速度"
          value={online ? download.value : '—'}
          unit={online ? download.unit : undefined}
          hint="实时下行速率"
          icon={ArrowDown}
          tone="primary"
        />
        <StatCard
          label="上传速度"
          value={online ? upload.value : '—'}
          unit={online ? upload.unit : undefined}
          hint="实时上行速率"
          icon={ArrowUp}
          tone="success"
        />
        <StatCard
          label="内存占用"
          value={online ? memoryUsage.value : '—'}
          unit={online ? memoryUsage.unit : undefined}
          hint={
            online && memoryLimit
              ? `约占上限 ${Math.round((memory.sample.inuse / memoryLimit) * 100)}%`
              : '内核进程占用'
          }
          icon={Cpu}
          tone="warning"
        />
        <StatCard
          label="活动连接"
          value={online && connectionCount !== undefined ? formatNumber(connectionCount) : '—'}
          unit={online && connectionCount !== undefined ? '条' : undefined}
          hint="当前活跃连接数"
          icon={Link2}
          tone="neutral"
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-4 pb-0">
            <div className="flex flex-col gap-1">
              <CardTitle>实时流量</CardTitle>
              <p className="text-xs text-muted-foreground">最近 2.5 分钟</p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-primary" />
                <span className="text-muted-foreground">下载</span>
                <span className="font-mono tabular-nums">{formatSpeed(traffic.sample.down)}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-success" />
                <span className="text-muted-foreground">上传</span>
                <span className="font-mono tabular-nums">{formatSpeed(traffic.sample.up)}</span>
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <TrafficChart samples={traffic.history} className="h-[220px] w-full" />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <ModeCard />
          <SystemCard />
        </div>
      </div>
    </div>
  )
}
