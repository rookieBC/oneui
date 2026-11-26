import type { ReactNode } from 'react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useConfigsQuery, useConnectionsQuery, useCoreStatus } from '@/hooks/use-mihomo'
import { formatBytes } from '@/lib/format'
import { endpointLabel } from '@/lib/mihomo/client'
import { useDemoStore } from '@/stores/demo'
import { useSettingsStore } from '@/stores/settings'

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/50 py-2 last:border-0 last:pb-0">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="truncate font-mono text-[11px] tabular-nums">{value}</span>
    </div>
  )
}

export function SystemCard() {
  const { online, version } = useCoreStatus()
  const configs = useConfigsQuery()
  const connections = useConnectionsQuery()
  const endpoint = useSettingsStore((state) => state.endpoint)
  const demo = useDemoStore((state) => state.active)

  const proxyPort = configs.data?.['mixed-port'] ?? configs.data?.port

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>系统信息</CardTitle>
      </CardHeader>
      <CardContent>
        <Row label="内核版本" value={online && version ? `mihomo ${version}` : '—'} />
        <Row label="控制器" value={demo ? '演示数据' : endpointLabel(endpoint)} />
        <Row label="混合端口" value={online && proxyPort ? proxyPort : '—'} />
        <Row
          label="累计下载"
          value={connections.data ? formatBytes(connections.data.downloadTotal) : '—'}
        />
        <Row
          label="累计上传"
          value={connections.data ? formatBytes(connections.data.uploadTotal) : '—'}
        />
      </CardContent>
    </Card>
  )
}
