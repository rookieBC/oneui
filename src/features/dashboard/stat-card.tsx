import type { LucideIcon } from 'lucide-react'

import { Card } from '@/components/ui/card'
import { cn } from '@/lib/cn'

type Tone = 'primary' | 'success' | 'warning' | 'neutral'

const toneStyles: Record<Tone, string> = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  neutral: 'bg-muted text-muted-foreground',
}

interface StatCardProps {
  label: string
  value: string
  unit?: string
  hint?: string
  icon: LucideIcon
  tone?: Tone
}

export function StatCard({
  label,
  value,
  unit,
  hint,
  icon: Icon,
  tone = 'neutral',
}: StatCardProps) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span
          className={cn('flex size-8 items-center justify-center rounded-lg', toneStyles[tone])}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-xl leading-none font-semibold tracking-tight tabular-nums sm:text-[22px]">
          {value}
        </span>
        {unit ? <span className="text-xs text-muted-foreground">{unit}</span> : null}
      </div>
      {hint ? <p className="mt-2 text-[11px] text-muted-foreground/70">{hint}</p> : null}
    </Card>
  )
}
