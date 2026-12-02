import { useQueryClient } from '@tanstack/react-query'
import { FileUp, Info, Monitor, Moon, RotateCcw, ShieldCheck, Sun, Tags } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'

import { ConnectionForm } from '@/components/connection-form'
import { ConnectionStatus } from '@/components/connection-status'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Segmented } from '@/components/ui/segmented'
import { useCoreStatus } from '@/hooks/use-mihomo'
import { type NodeAliases, parseAliases } from '@/lib/aliases'
import { APP_VERSION, LINKS } from '@/lib/constants'
import { useAliasesStore } from '@/stores/aliases'
import { useSettingsStore } from '@/stores/settings'
import { useDemoStore } from '@/stores/demo'
import { useThemeStore, type Theme } from '@/stores/theme'

const THEME_OPTIONS: { value: Theme; label: string; icon: ReactNode }[] = [
  { value: 'light', label: '浅色', icon: <Sun className="size-3.5" /> },
  { value: 'dark', label: '深色', icon: <Moon className="size-3.5" /> },
  { value: 'system', label: '跟随系统', icon: <Monitor className="size-3.5" /> },
]

export default function SettingsPage() {
  const { online, version, loading } = useCoreStatus()
  const demo = useDemoStore((state) => state.active)
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)
  const reset = useSettingsStore((state) => state.reset)
  const endpoint = useSettingsStore((state) => state.endpoint)
  const secret = useSettingsStore((state) => state.secret)
  const queryClient = useQueryClient()
  const [confirmReset, setConfirmReset] = useState(false)
  const aliases = useAliasesStore((state) => state.aliases)
  const setAliases = useAliasesStore((state) => state.setAliases)
  const clearAliases = useAliasesStore((state) => state.clear)
  const aliasInput = useRef<HTMLInputElement | null>(null)
  const [aliasError, setAliasError] = useState<string | null>(null)
  const aliasCount = Object.keys(aliases).length

  const importAliases = async (file: File) => {
    setAliasError(null)
    try {
      const parsed: NodeAliases = parseAliases(JSON.parse(await file.text()))
      const count = Object.keys(parsed).length
      if (count === 0) {
        setAliasError('这个文件里没有可识别的节点映射')
        return
      }
      setAliases(parsed)
    } catch {
      setAliasError('不是有效的 JSON 文件')
    }
  }

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    reset()
    queryClient.clear()
    setConfirmReset(false)
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="sr-only">设置</h1>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs text-muted-foreground">连接、外观与本地数据。</p>
        {demo ? (
          <Badge variant="warning">演示模式</Badge>
        ) : online ? (
          <Badge variant="success">已连接</Badge>
        ) : loading ? (
          <Badge variant="warning">连接中</Badge>
        ) : (
          <Badge variant="outline">未连接</Badge>
        )}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div className="space-y-1.5">
              <CardTitle>内核连接</CardTitle>
              <CardDescription>
                {online && version
                  ? `mihomo ${version} · 连接正常`
                  : '配置 external-controller 后即可读取内核数据。'}
              </CardDescription>
            </div>
            <ConnectionStatus />
          </CardHeader>
          <CardContent>
            <ConnectionForm key={`${endpoint}:${secret}`} />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>外观</CardTitle>
              <CardDescription>主题会立即生效，并记住你的选择。</CardDescription>
            </CardHeader>
            <CardContent>
              <Segmented
                ariaLabel="主题"
                value={theme}
                options={THEME_OPTIONS}
                onChange={setTheme}
                className="w-full"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>安全提示</CardTitle>
              <CardDescription className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" />
                <span>
                  密钥保存在当前浏览器的 localStorage 中，不会上传到任何服务器。共用设备请谨慎保存。
                </span>
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tags className="size-4 text-muted-foreground" />
                节点别名
              </CardTitle>
              <CardDescription>
                有些客户端把节点写进内核时用{' '}
                <code className="font-mono text-2xs">node-&lt;hash&gt;</code>{' '}
                这样的名字，友好名字只存在它自己的库里。导入那份文件即可在 OneUI 里显示原名。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => aliasInput.current?.click()}>
                  <FileUp className="size-3.5" />
                  导入映射文件
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={aliasCount === 0}
                  onClick={() => {
                    clearAliases()
                    setAliasError(null)
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  清除别名
                </Button>
                <span className="text-2xs text-muted-foreground tabular-nums">
                  {aliasCount > 0 ? `已导入 ${aliasCount} 条` : '尚未导入'}
                </span>
                <input
                  ref={aliasInput}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  aria-label="选择节点别名文件"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) void importAliases(file)
                    event.target.value = ''
                  }}
                />
              </div>
              {aliasError ? <p className="text-2xs text-danger">{aliasError}</p> : null}
              <p className="text-2xs leading-relaxed text-muted-foreground/80">
                支持 Satelite 的 <code className="font-mono">data/store.json</code>
                （读取 <code className="font-mono">nodes[].id</code> 与{' '}
                <code className="font-mono">name</code>），也支持直接的{' '}
                <code className="font-mono">{'{"内核节点名": "显示名"}'}</code> 映射。只保存在本地。
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>本地数据</CardTitle>
              <CardDescription>清除连接配置与请求缓存，主题设置不受影响。</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={confirmReset ? 'danger' : 'outline'}
                  size="sm"
                  onClick={handleReset}
                  onBlur={() => setConfirmReset(false)}
                >
                  <RotateCcw className="size-3.5" />
                  {confirmReset ? '确认清除？' : '清除本地数据'}
                </Button>
                {confirmReset ? (
                  <span className="text-xs text-muted-foreground">再次点击以确认</span>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>关于</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">OneUI 版本</span>
                <span className="font-mono">v{APP_VERSION}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">API 文档</span>
                <a
                  href={LINKS.mihomoApi}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  mihomo wiki
                  <Info className="size-3" />
                </a>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
