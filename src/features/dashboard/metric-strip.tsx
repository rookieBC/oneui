import { ArrowDown, ArrowUp, Cpu, Link2 } from 'lucide-react'
import { type ReactNode, useMemo } from 'react'
import { useNavigate } from 'react-router'

import { cn } from '@/lib/cn'
import { formatBytes, formatNumber, formatSpeed, splitUnit } from '@/lib/format'

import { Sparkline } from './sparkline'

const SPARK_WINDOW = 40

interface MetricProps {
  label: string
  value: string
  unit?: string
  hint?: string
  icon: ReactNode
  series?: number[]
  accent: string
  fill?: string
  onClick: () => void
}

function Metric({ label, value, unit, hint, icon, series, accent, fill, onClick }: MetricProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group relative overflow-hidden rounded-xl border border-border bg-card px-4 py-3 text-left shadow-card',
        'transition-colors hover:border-border/80 hover:bg-muted/30',
        'focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-2xs text-muted-foreground">
          {icon}
          {label}
        </span>
        {hint ? <span className="text-2xs text-muted-foreground/60">{hint}</span> : null}
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="font-mono text-lg leading-none font-semibold tabular-nums">{value}</span>
        {unit ? <span className="text-2xs text-muted-foreground">{unit}</span> : null}
      </div>
      {series && series.length > 1 ? (
        <Sparkline
          values={series}
          stroke={accent}
          fill={fill}
          className="pointer-events-none absolute right-0 bottom-0 h-8 w-24 opacity-70"
        />
      ) : null}
    </button>
  )
}

interface MetricStripProps {
  online: boolean
  down: number
  up: number
  memoryInUse: number
  memoryLimit?: number
  connections?: number
  downSeries: number[]
  upSeries: number[]
  onOpenDetails: () => void
}

export function MetricStrip({
  online,
  down,
  up,
  memoryInUse,
  memoryLimit,
  connections,
  downSeries,
  upSeries,
  onOpenDetails,
}: MetricStripProps) {
  const downValue = splitUnit(formatSpeed(online ? down : 0))
  const upValue = splitUnit(formatSpeed(online ? up : 0))
  const memory = splitUnit(formatBytes(online ? memoryInUse : 0))
  const memoryPercent = memoryLimit ? Math.round((memoryInUse / memoryLimit) * 100) : undefined

  const navigate = useNavigate()
  const downRecent = useMemo(() => downSeries.slice(-SPARK_WINDOW), [downSeries])
  const upRecent = useMemo(() => upSeries.slice(-SPARK_WINDOW), [upSeries])

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Metric
        label="下载速度"
        value={online ? downValue.value : '—'}
        unit={online ? downValue.unit : undefined}
        icon={<ArrowDown className="size-3.5" />}
        series={online ? downRecent : undefined}
        accent="#8d9df0"
        fill="rgba(141, 157, 240, 0.14)"
        onClick={onOpenDetails}
      />
      <Metric
        label="上传速度"
        value={online ? upValue.value : '—'}
        unit={online ? upValue.unit : undefined}
        icon={<ArrowUp className="size-3.5" />}
        series={online ? upRecent : undefined}
        accent="#6fc39b"
        fill="rgba(111, 195, 155, 0.14)"
        onClick={onOpenDetails}
      />
      <Metric
        label="内存"
        value={online ? memory.value : '—'}
        unit={online ? memory.unit : undefined}
        hint={memoryPercent === undefined ? undefined : `${memoryPercent}%`}
        icon={<Cpu className="size-3.5" />}
        accent="#c9a227"
        onClick={onOpenDetails}
      />
      <Metric
        label="连接"
        value={connections === undefined || !online ? '—' : formatNumber(connections)}
        unit={connections === undefined || !online ? undefined : '条'}
        icon={<Link2 className="size-3.5" />}
        accent="#8b8f99"
        onClick={() => navigate('/connections')}
      />
    </div>
  )
}
