import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  Globe2,
  RefreshCw,
  RotateCw,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react'
import { Suspense, lazy, useState } from 'react'

import { ConnectPrompt } from '@/components/connect-prompt'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  useConfigsQuery,
  useCoreStatus,
  useIsOnline,
  useReloadConfig,
  useRestartCore,
  useUpgradeGeo,
} from '@/hooks/use-mihomo'
import { cn } from '@/lib/cn'
import { describeError } from '@/lib/mihomo/client'
import { useDemoStore } from '@/stores/demo'

const YamlEditor = lazy(() => import('./yaml-editor'))

const TEMPLATE = `# OneUI · mihomo 配置片段
# 只提交你想覆盖的字段：PUT /configs?force=true 会按 payload 重建运行时配置。
mixed-port: 7890
allow-lan: false
bind-address: '*'
mode: rule
log-level: info
ipv6: false

dns:
  enable: true
  enhanced-mode: fake-ip
  nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query

tun:
  enable: false
  stack: system
  auto-route: true
`

type Result = { kind: 'ok' | 'error'; message: string } | null

function ResultLine({ result }: { result: Result }) {
  if (!result) return null
  return (
    <p
      className={cn(
        'flex items-start gap-1.5 text-2xs',
        result.kind === 'ok' ? 'text-success' : 'text-danger',
      )}
    >
      {result.kind === 'ok' ? (
        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
      ) : (
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
      )}
      <span className="break-words">{result.message}</span>
    </p>
  )
}

export default function ConfigPage() {
  const online = useIsOnline()
  const demo = useDemoStore((state) => state.active)
  const { loading, error: statusError, version } = useCoreStatus()
  const configsQuery = useConfigsQuery()
  const reload = useReloadConfig()
  const restart = useRestartCore()
  const upgradeGeo = useUpgradeGeo()

  const [path, setPath] = useState('')
  const [force, setForce] = useState(true)
  const [draft, setDraft] = useState('')
  const [reloadResult, setReloadResult] = useState<Result>(null)
  const [applyResult, setApplyResult] = useState<Result>(null)
  const [maintainResult, setMaintainResult] = useState<Result>(null)
  const [confirm, setConfirm] = useState<'apply' | 'restart' | null>(null)

  if (!online) {
    return <ConnectPrompt error={loading ? undefined : statusError} />
  }

  const doReload = () => {
    setReloadResult(null)
    reload.mutate(
      { path: path.trim() || undefined, force },
      {
        onSuccess: () =>
          setReloadResult({
            kind: 'ok',
            message: path.trim() ? `已从 ${path.trim()} 重载` : '已按默认配置文件重载',
          }),
        onError: (mutationError) =>
          setReloadResult({ kind: 'error', message: describeError(mutationError) }),
      },
    )
  }

  const doApply = () => {
    setApplyResult(null)
    setConfirm(null)
    reload.mutate(
      { path: '', payload: draft, force: true },
      {
        onSuccess: () => {
          setApplyResult({ kind: 'ok', message: '配置已应用，代理与规则已重建' })
          setDraft('')
        },
        onError: (mutationError) =>
          setApplyResult({ kind: 'error', message: describeError(mutationError) }),
      },
    )
  }

  const doRestart = () => {
    setMaintainResult(null)
    setConfirm(null)
    restart.mutate(undefined, {
      onSuccess: () =>
        setMaintainResult({ kind: 'ok', message: '已发送重启指令，内核会在几秒内重新加载' }),
      onError: (mutationError) =>
        setMaintainResult({ kind: 'error', message: describeError(mutationError) }),
    })
  }

  const doUpgradeGeo = () => {
    setMaintainResult(null)
    upgradeGeo.mutate(undefined, {
      onSuccess: () => setMaintainResult({ kind: 'ok', message: 'GeoIP / GeoSite 数据库已更新' }),
      onError: (mutationError) =>
        setMaintainResult({ kind: 'error', message: describeError(mutationError) }),
    })
  }

  const exportConfigs = () => {
    const data = configsQuery.data
    if (!data) return
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'oneui-runtime-config.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <h1 className="sr-only">配置</h1>

      <div className="grid min-h-0 flex-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]">
        <Card className="flex min-h-[26rem] flex-col xl:h-full">
          <CardHeader className="flex-row items-start justify-between gap-4 pb-3">
            <div className="space-y-1.5">
              <CardTitle className="flex items-center gap-2">
                <FileCode2 className="size-4 text-muted-foreground" />
                YAML 编辑
              </CardTitle>
              <CardDescription>
                应用后以 payload 重建运行时配置，需要内核支持 <code>PUT /configs</code>。
              </CardDescription>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraft(TEMPLATE)
                  setApplyResult(null)
                }}
              >
                <Wand2 className="size-3.5" />
                插入模板
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={!draft}
                onClick={() => {
                  setDraft('')
                  setApplyResult(null)
                }}
              >
                <Trash2 className="size-3.5" />
                清空
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!draft.trim()}
                isLoading={reload.isPending && Boolean(draft)}
                onClick={() => setConfirm('apply')}
              >
                <Upload className="size-3.5" />
                应用
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-3 pt-0">
            <div className="min-h-[18rem] flex-1 overflow-hidden rounded-lg border border-border/60 bg-background/50">
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center text-2xs text-muted-foreground">
                    正在加载编辑器…
                  </div>
                }
              >
                <YamlEditor
                  value={draft}
                  onChange={setDraft}
                  placeholderText={'粘贴完整或部分 mihomo 配置，或点击右上角「插入模板」。'}
                />
              </Suspense>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-2xs text-muted-foreground tabular-nums">
                {draft ? `${draft.split('\n').length} 行 · ${draft.length} 字符` : '尚未填写内容'}
              </span>
              <ResultLine result={applyResult} />
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="size-4 text-muted-foreground" />
                重载配置文件
              </CardTitle>
              <CardDescription>从内核所在机器的文件重新读取配置。</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-2xs text-muted-foreground">配置文件路径</span>
                <Input
                  value={path}
                  onChange={(event) => setPath(event.target.value)}
                  placeholder="留空使用默认 -f 指定的配置"
                  className="h-9 font-mono text-xs"
                />
              </label>

              <label
                htmlFor="force-reload"
                className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/20 px-3 py-2"
              >
                <span className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium">强制重载</span>
                  <span className="text-2xs text-muted-foreground">即使配置未变化也重新加载</span>
                </span>
                <Switch id="force-reload" checked={force} onCheckedChange={setForce} />
              </label>

              <Button
                variant="primary"
                className="w-full"
                isLoading={reload.isPending && !draft}
                onClick={doReload}
              >
                <RotateCw className="size-4" />
                重载配置
              </Button>
              <ResultLine result={reloadResult} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="size-4 text-muted-foreground" />
                内核维护
              </CardTitle>
              <CardDescription>
                {version ? `当前运行 mihomo ${version}` : '需要内核支持对应接口。'}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                isLoading={restart.isPending}
                onClick={() => setConfirm('restart')}
              >
                <RotateCw className="size-3.5" />
                重启内核
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                isLoading={upgradeGeo.isPending}
                onClick={doUpgradeGeo}
              >
                <Globe2 className="size-3.5" />
                更新 GeoIP 数据库
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                disabled={!configsQuery.data}
                onClick={exportConfigs}
              >
                <Download className="size-3.5" />
                导出运行配置（JSON）
              </Button>
              <ResultLine result={maintainResult} />
              {demo ? (
                <p className="text-2xs text-muted-foreground/70">
                  演示模式下这些操作只返回成功，不会影响任何真实内核。
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={confirm !== null} onOpenChange={(open) => setConfirm(open ? confirm : null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{confirm === 'restart' ? '重启内核？' : '应用这份 YAML？'}</DialogTitle>
            <DialogDescription>
              {confirm === 'restart'
                ? '重启会中断所有现有连接，内核恢复期间控制台会短暂失联。'
                : '内核会按 payload 重建代理、规则与监听端口，正在进行的连接会重新建立。'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              取消
            </Button>
            <Button variant="danger" onClick={confirm === 'restart' ? doRestart : doApply}>
              {confirm === 'restart' ? '重启' : '应用配置'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
