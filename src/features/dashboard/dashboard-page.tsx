import { useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { useState } from 'react'

import { ConnectPrompt } from '@/components/connect-prompt'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  mihomoKeys,
  useConfigsQuery,
  useConnectionsQuery,
  useCoreStatus,
  useIsOnline,
} from '@/hooks/use-mihomo'
import { useMemoryStream, useTrafficStream } from '@/hooks/use-mihomo-streams'

import { CurrentEgressCard } from './current-egress-card'
import { MetricStrip } from './metric-strip'
import { QuickSwitchDialog } from './quick-switch-dialog'
import { RunDetailsSheet } from './run-details-sheet'
import { RuntimeCard } from './runtime-card'

export default function DashboardPage() {
  const online = useIsOnline()
  const { loading, error } = useCoreStatus()
  const configs = useConfigsQuery()
  const traffic = useTrafficStream(online)
  const memory = useMemoryStream(online)
  const connections = useConnectionsQuery()
  const queryClient = useQueryClient()

  const [switchOpen, setSwitchOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)

  const connectionCount = connections.data?.connections.length
  const mode = configs.data?.mode
  const modeLabel = mode === 'global' ? '全局' : mode === 'direct' ? '直连' : '规则'

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: mihomoKeys.all })
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="概览"
        description={
          online
            ? `当前出口与运行状态，路由按${modeLabel}模式分流。`
            : '连接内核后显示当前出口与运行状态。'
        }
        badge={
          online ? (
            <Badge variant="success">运行中</Badge>
          ) : loading ? (
            <Badge variant="warning">连接中</Badge>
          ) : (
            <Badge variant="outline">未连接</Badge>
          )
        }
        actions={
          <Button variant="outline" size="sm" onClick={refreshAll}>
            <RefreshCw className="size-4" />
            刷新
          </Button>
        }
      />

      {online ? (
        <>
          <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
            <CurrentEgressCard online={online} onSwitch={() => setSwitchOpen(true)} />
            <RuntimeCard online={online} />
          </div>

          <MetricStrip
            online={online}
            down={traffic.sample.down}
            up={traffic.sample.up}
            memoryInUse={memory.sample.inuse}
            memoryLimit={memory.sample.oslimit}
            connections={connectionCount}
            downSeries={traffic.history.map((sample) => sample.down)}
            upSeries={traffic.history.map((sample) => sample.up)}
            onOpenDetails={() => setDetailsOpen(true)}
          />

          <QuickSwitchDialog open={switchOpen} onOpenChange={setSwitchOpen} />
          <RunDetailsSheet
            open={detailsOpen}
            onOpenChange={setDetailsOpen}
            traffic={traffic}
            memory={memory}
          />
        </>
      ) : (
        <ConnectPrompt error={loading ? undefined : error} />
      )}
    </div>
  )
}
