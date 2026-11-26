import { useState } from 'react'

import { ConnectPrompt } from '@/components/connect-prompt'
import { useConnectionsQuery, useCoreStatus, useIsOnline } from '@/hooks/use-mihomo'
import { useMemoryStream, useTrafficStream } from '@/hooks/use-mihomo-streams'

import { CurrentEgressCard } from './current-egress-card'
import { MetricStrip } from './metric-strip'
import { QuickSwitchDialog } from './quick-switch-dialog'
import { RunDetailsSheet } from './run-details-sheet'
import { RuntimeCard } from './runtime-card'

export default function DashboardPage() {
  const online = useIsOnline()
  const { loading, error } = useCoreStatus()
  const traffic = useTrafficStream(online)
  const memory = useMemoryStream(online)
  const connections = useConnectionsQuery()

  const [switchOpen, setSwitchOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)

  const connectionCount = connections.data?.connections.length

  return (
    <div className="flex flex-1 flex-col gap-4">
      {/* The sidebar already marks the active page; keep the outline for screen readers only. */}
      <h1 className="sr-only">概览</h1>

      {online ? (
        <>
          <div className="grid gap-4 lg:flex-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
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
