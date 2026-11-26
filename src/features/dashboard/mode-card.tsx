import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Segmented } from '@/components/ui/segmented'
import { useConfigsQuery, useCoreStatus, useSetMode } from '@/hooks/use-mihomo'
import { describeError } from '@/lib/mihomo/client'
import type { ProxyMode } from '@/lib/mihomo/types'

const MODES: { value: ProxyMode; label: string }[] = [
  { value: 'rule', label: '规则' },
  { value: 'global', label: '全局' },
  { value: 'direct', label: '直连' },
]

const MODE_HINTS: Record<ProxyMode, string> = {
  rule: '按规则分流流量，适合日常使用。',
  global: '所有流量都走当前选中的节点。',
  direct: '所有流量直连，不经过代理。',
}

export function ModeCard() {
  const { online } = useCoreStatus()
  const configs = useConfigsQuery()
  const setMode = useSetMode()
  const mode = configs.data?.mode ?? 'rule'

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>运行模式</CardTitle>
        <CardDescription>切换后立即生效，不会重载配置。</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Segmented
          ariaLabel="运行模式"
          value={mode}
          options={MODES}
          disabled={!online || setMode.isPending}
          onChange={(next) => setMode.mutate(next)}
          className="w-full"
        />
        <p className="text-[11px] leading-relaxed text-muted-foreground">{MODE_HINTS[mode]}</p>
        {setMode.isError ? (
          <p className="text-[11px] text-danger">{describeError(setMode.error)}</p>
        ) : null}
      </CardContent>
    </Card>
  )
}
