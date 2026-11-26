import { useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, ExternalLink, PlugZap } from 'lucide-react'
import { useId, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { mihomoKeys } from '@/hooks/use-mihomo'
import { cn } from '@/lib/cn'
import { describeError, MihomoClient, normalizeEndpoint } from '@/lib/mihomo/client'
import { useDemoStore } from '@/stores/demo'
import { useSettingsStore } from '@/stores/settings'

interface TestResult {
  ok: boolean
  message: string
}

function validateEndpoint(value: string): string | null {
  if (!value.trim()) return null
  try {
    const url = new URL(normalizeEndpoint(value))
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return '仅支持 http:// 或 https:// 地址'
    }
    return null
  } catch {
    return '请输入合法地址，例如 127.0.0.1:9090'
  }
}

interface ConnectionFormProps {
  onDone?: () => void
  className?: string
}

/**
 * Endpoint + secret form shared by the connection dialog and the settings page.
 * Testing never overwrites the saved configuration until the user saves.
 */
export function ConnectionForm({ onDone, className }: ConnectionFormProps) {
  const storedEndpoint = useSettingsStore((state) => state.endpoint)
  const storedSecret = useSettingsStore((state) => state.secret)
  const setConnection = useSettingsStore((state) => state.setConnection)
  const queryClient = useQueryClient()

  const formId = useId()
  const [endpoint, setEndpoint] = useState(storedEndpoint)
  const [secret, setSecret] = useState(storedSecret)
  const [showSecret, setShowSecret] = useState(false)
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<TestResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const resetFeedback = () => {
    setResult(null)
    setError(null)
  }

  const handleTest = async () => {
    const validationError = validateEndpoint(endpoint)
    if (validationError) {
      setError(validationError)
      setResult(null)
      return
    }

    setTesting(true)
    setError(null)
    setResult(null)
    try {
      const client = new MihomoClient({ endpoint, secret })
      const info = await client.version()
      setResult({ ok: true, message: `连接成功 · mihomo ${info.version}` })
    } catch (testError) {
      setResult({ ok: false, message: describeError(testError) })
    } finally {
      setTesting(false)
    }
  }

  const handleSave = () => {
    const validationError = validateEndpoint(endpoint)
    if (validationError) {
      setError(validationError)
      return
    }

    useDemoStore.getState().disable()
    setConnection(endpoint, secret)
    void queryClient.invalidateQueries({ queryKey: mihomoKeys.all })
    onDone?.()
  }

  return (
    <form
      className={cn('flex flex-col gap-4', className)}
      onSubmit={(event) => {
        event.preventDefault()
        handleSave()
      }}
    >
      <Field
        label="控制器地址"
        htmlFor={`${formId}-endpoint`}
        description={
          endpoint.trim()
            ? 'mihomo 配置中的 external-controller，例如 127.0.0.1:9090。'
            : '留空表示使用当前站点，适用于由 mihomo 直接托管的 UI。'
        }
        error={error}
      >
        <Input
          id={`${formId}-endpoint`}
          value={endpoint}
          onChange={(event) => {
            setEndpoint(event.target.value)
            resetFeedback()
          }}
          placeholder="127.0.0.1:9090"
          autoComplete="url"
          spellCheck={false}
          inputMode="url"
        />
      </Field>

      <Field
        label="API 密钥"
        htmlFor={`${formId}-secret`}
        description="对应 mihomo 配置中的 secret。未设置则留空。"
      >
        <div className="relative">
          <Input
            id={`${formId}-secret`}
            type={showSecret ? 'text' : 'password'}
            value={secret}
            onChange={(event) => {
              setSecret(event.target.value)
              resetFeedback()
            }}
            placeholder="可留空"
            autoComplete="off"
            spellCheck={false}
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setShowSecret((value) => !value)}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground"
            aria-label={showSecret ? '隐藏密钥' : '显示密钥'}
          >
            {showSecret ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>

      <div className="rounded-lg border border-border/70 bg-muted/40 px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
        <p className="mb-1 font-medium text-foreground/80">内核侧需要开启</p>
        <pre className="font-mono text-[11px] leading-relaxed">
          {`external-controller: 0.0.0.0:9090\nexternal-ui: ui`}
        </pre>
        <a
          href="https://wiki.metacubex.one/config/general/"
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-primary hover:underline"
        >
          查看 mihomo 文档
          <ExternalLink className="size-3" />
        </a>
      </div>

      {result ? (
        <div
          className={cn(
            'rounded-lg border px-3 py-2 text-xs leading-relaxed',
            result.ok
              ? 'border-success/25 bg-success/10 text-success'
              : 'border-danger/25 bg-danger/10 text-danger',
          )}
          role="status"
        >
          {result.message}
        </div>
      ) : null}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={handleTest} isLoading={testing}>
            <PlugZap className="size-3.5" />
            测试连接
          </Button>
          {endpoint ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEndpoint('')
                resetFeedback()
              }}
            >
              使用当前站点
            </Button>
          ) : null}
        </div>
        <Button type="submit" size="md" className="sm:min-w-28">
          保存并连接
        </Button>
      </div>
    </form>
  )
}
