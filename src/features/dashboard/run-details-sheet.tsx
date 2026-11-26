import { ArrowDown, ArrowUp } from 'lucide-react'

import { Sheet } from '@/components/ui/sheet'
import { useConnectionsQuery } from '@/hooks/use-mihomo'
import type { MemoryStream, TrafficStream } from '@/hooks/use-mihomo-streams'
import { formatBytes, formatNumber, formatSpeed } from '@/lib/format'

import { SystemCard } from './system-card'
import { TrafficChart } from './traffic-chart'

interface RunDetailsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  traffic: TrafficStream
  memory: MemoryStream
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
      <p className="text-2xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-sm font-medium tabular-nums">{value}</p>
    </div>
  )
}

export function RunDetailsSheet({ open, onOpenChange, traffic, memory }: RunDetailsSheetProps) {
  const connections = useConnectionsQuery()
  const snapshot = connections.data

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side="right"
      title="运行详情"
      description="实时流量、内存与内核状态"
    >
      <div className="flex-1 space-y-5 overflow-y-auto p-6 pt-3">
        <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-medium">实时流量</span>
            <span className="flex items-center gap-3 text-2xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <ArrowDown className="size-3.5 text-primary" />
                {formatSpeed(traffic.sample.down)}
              </span>
              <span className="flex items-center gap-1">
                <ArrowUp className="size-3.5 text-success" />
                {formatSpeed(traffic.sample.up)}
              </span>
            </span>
          </div>
          <TrafficChart samples={traffic.history} className="h-[200px] w-full" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Stat label="累计下载" value={snapshot ? formatBytes(snapshot.downloadTotal) : '—'} />
          <Stat label="累计上传" value={snapshot ? formatBytes(snapshot.uploadTotal) : '—'} />
          <Stat label="内存占用" value={formatBytes(memory.sample.inuse)} />
          <Stat
            label="连接总数"
            value={snapshot ? `${formatNumber(snapshot.connections.length)} 条` : '—'}
          />
        </div>

        {memory.sample.oslimit ? (
          <div>
            <div className="mb-1.5 flex items-center justify-between text-2xs text-muted-foreground">
              <span>内存上限</span>
              <span className="font-mono tabular-nums">
                {formatBytes(memory.sample.inuse)} / {formatBytes(memory.sample.oslimit)}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-warning"
                style={{
                  width: `${Math.max(2, Math.min(100, (memory.sample.inuse / memory.sample.oslimit) * 100))}%`,
                }}
              />
            </div>
          </div>
        ) : null}

        <SystemCard />
      </div>
    </Sheet>
  )
}
