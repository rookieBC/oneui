import { ExternalLink, PlugZap, Sparkles, Zap } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { LINKS } from '@/lib/constants'
import { describeError } from '@/lib/mihomo/client'
import { useDemoStore } from '@/stores/demo'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore } from '@/stores/ui'

interface ConnectPromptProps {
  error?: unknown
}

export function ConnectPrompt({ error }: ConnectPromptProps) {
  const openConnectionDialog = useUiStore((state) => state.openConnectionDialog)
  const enableDemo = useDemoStore((state) => state.enable)
  const endpoint = useSettingsStore((state) => state.endpoint)

  return (
    <Card className="relative overflow-hidden border-primary/25">
      <div className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Zap className="size-6" />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <h2 className="text-base font-semibold">
            {endpoint ? '无法连接到 mihomo 内核' : '还没有连接到 mihomo 内核'}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {endpoint
              ? '请确认 external-controller 地址、密钥以及内核是否在运行。'
              : '填入 external-controller 地址与密钥即可开始，配置只保存在本地浏览器。'}
            <a
              href={LINKS.controllerConfig}
              target="_blank"
              rel="noreferrer"
              className="ml-1 inline-flex items-center gap-0.5 whitespace-nowrap text-primary hover:underline"
            >
              配置说明
              <ExternalLink className="size-3" />
            </a>
          </p>
          {endpoint && error ? (
            <p className="font-mono text-[11px] break-all text-danger">{describeError(error)}</p>
          ) : null}
          {!endpoint && error ? (
            <p className="text-[11px] text-muted-foreground/70">
              已自动探测当前站点，未发现可用的 mihomo API。
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button onClick={openConnectionDialog}>
            <PlugZap className="size-4" />
            配置连接
          </Button>
          <Button variant="outline" onClick={enableDemo}>
            <Sparkles className="size-4" />
            查看演示数据
          </Button>
        </div>
      </div>
    </Card>
  )
}
