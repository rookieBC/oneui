import { Sparkles } from 'lucide-react'

import { useDemoStore } from '@/stores/demo'

/** Thin strip that makes the fixture-backed demo mode impossible to miss. */
export function DemoBanner() {
  const active = useDemoStore((state) => state.active)
  const disable = useDemoStore((state) => state.disable)

  if (!active) return null

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-b border-warning/25 bg-warning/10 px-4 py-1.5 text-[11px]">
      <Sparkles className="size-3.5 shrink-0 text-warning" />
      <span className="font-medium">演示模式</span>
      <span className="hidden text-muted-foreground sm:inline">数据为虚构，操作仅影响当前页面</span>
      <button
        type="button"
        onClick={disable}
        className="ml-1 rounded text-primary underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
      >
        退出演示
      </button>
    </div>
  )
}
