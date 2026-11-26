import { cn } from '@/lib/cn'

export type CoreState = 'online' | 'offline' | 'loading'

const dotColor: Record<CoreState, string> = {
  online: 'bg-success',
  offline: 'bg-muted-foreground/50',
  loading: 'bg-warning',
}

interface StatusDotProps {
  status: CoreState
  className?: string
  pulse?: boolean
}

export function StatusDot({ status, className, pulse = true }: StatusDotProps) {
  return (
    <span className={cn('relative flex size-2', className)} aria-hidden>
      {status === 'online' && pulse ? (
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
      ) : null}
      <span className={cn('relative inline-flex size-2 rounded-full', dotColor[status])} />
    </span>
  )
}
