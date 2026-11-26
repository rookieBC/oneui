import { Check, PlugZap, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/cn'
import { useUiStore } from '@/stores/ui'

interface FeaturePlaceholderProps {
  icon: LucideIcon
  title: string
  description: string
  plans: string[]
  badge?: ReactNode
}

/**
 * Shared shell for pages whose endpoints are wired up but whose UI is still
 * being built. Keeps the navigation honest instead of shipping blank screens.
 */
export function FeaturePlaceholder({
  icon: Icon,
  title,
  description,
  plans,
  badge,
}: FeaturePlaceholderProps) {
  const openConnectionDialog = useUiStore((state) => state.openConnectionDialog)

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        badge={badge ?? <Badge variant="warning">开发中</Badge>}
      />

      <Card className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-32 -right-24 size-72 rounded-full bg-primary/8 blur-3xl" />
        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div className="space-y-4">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Icon className="size-6" />
            </div>
            <div className="max-w-md space-y-2">
              <h2 className="text-lg font-semibold tracking-tight">{title}正在开发中</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openConnectionDialog}
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
              >
                <PlugZap className="size-3.5" />
                连接内核
              </button>
              <span className="text-[11px] text-muted-foreground/60">
                API 层已就绪，界面将在下一阶段完成
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/30 p-5">
            <p className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground/70 uppercase">
              即将支持
            </p>
            <ul className="mt-3 space-y-2.5">
              {plans.map((plan) => (
                <li key={plan} className="flex gap-2 text-xs leading-relaxed">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-success/80" />
                  <span className="text-muted-foreground">{plan}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>
    </div>
  )
}
