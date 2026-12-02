import { FileUp, RotateCcw, Tags } from 'lucide-react'
import { useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { type NodeAliases, parseAliases } from '@/lib/aliases'
import { cn } from '@/lib/cn'
import { useAliasesStore } from '@/stores/aliases'

/** Applies a parsed mapping and reports how it went. */
function useAliasImport() {
  const setAliases = useAliasesStore((state) => state.setAliases)
  const clearAliases = useAliasesStore((state) => state.clear)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const apply = (raw: unknown) => {
    const parsed: NodeAliases = parseAliases(raw)
    const count = Object.keys(parsed).length
    if (count === 0) {
      setMessage(null)
      setError('没有识别到节点映射，确认选的是客户端的数据文件（内含 nodes[].id 与 name）')
      return false
    }
    setAliases(parsed)
    setError(null)
    setMessage(`已导入 ${count} 条别名`)
    return true
  }

  const applyText = (text: string) => {
    try {
      return apply(JSON.parse(text))
    } catch {
      setMessage(null)
      setError('不是有效的 JSON')
      return false
    }
  }

  const applyFile = async (file: File) => {
    try {
      return applyText(await file.text())
    } catch {
      setMessage(null)
      setError('读取文件失败')
      return false
    }
  }

  const reset = () => {
    clearAliases()
    setError(null)
    setMessage(null)
  }

  return { applyFile, applyText, reset, error, message, setError, setMessage }
}

export function AliasImporter() {
  const aliases = useAliasesStore((state) => state.aliases)
  const { applyFile, applyText, reset, error, message, setError, setMessage } = useAliasImport()
  const fileInput = useRef<HTMLInputElement | null>(null)
  const [draft, setDraft] = useState('')
  const [dragging, setDragging] = useState(false)
  const count = Object.keys(aliases).length

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Tags className="size-4 text-muted-foreground" />
          节点别名
        </CardTitle>
        <CardDescription>
          有些客户端写进内核的节点名是 <code className="font-mono text-2xs">node-&lt;hash&gt;</code>
          ，可读名字只留在它自己的数据文件里。把那份文件拖进来，或粘贴它的 JSON，即可在 OneUI
          里显示原名。
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            const file = event.dataTransfer.files?.[0]
            if (file) void applyFile(file)
          }}
          className={cn(
            'flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center transition-colors',
            dragging ? 'border-primary/60 bg-primary/5' : 'border-border/70 bg-muted/20',
          )}
        >
          <FileUp className={cn('size-5', dragging ? 'text-primary' : 'text-muted-foreground')} />
          <p className="text-xs text-muted-foreground">
            把 <code className="font-mono">store.json</code> 或映射文件拖到这里
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
              选择文件
            </Button>
            <span className="text-2xs text-muted-foreground/70">
              macOS 隐藏目录可用 <kbd className="font-mono">⌘⇧G</kbd> 跳转
            </span>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="选择节点别名文件"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void applyFile(file)
              event.target.value = ''
            }}
          />
        </div>

        <details className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
          <summary className="cursor-pointer text-xs text-muted-foreground select-none">
            或者直接粘贴 JSON
          </summary>
          <div className="mt-2 space-y-2">
            <textarea
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value)
                setError(null)
                setMessage(null)
              }}
              spellCheck={false}
              placeholder={'{"node-1fd9461e1e58e8f6": "🇭🇰 日用 专线 香港[0.2]"}'}
              aria-label="粘贴节点别名 JSON"
              className={cn(
                'h-28 w-full resize-y rounded-lg border border-input bg-background/60 p-2.5 font-mono text-2xs',
                'placeholder:text-muted-foreground/50 focus-visible:border-ring/70 focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:outline-none',
              )}
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={!draft.trim()}
              onClick={() => {
                if (applyText(draft)) setDraft('')
              }}
            >
              应用粘贴内容
            </Button>
          </div>
        </details>

        <div className="flex flex-wrap items-center gap-3 text-2xs">
          <span className="text-muted-foreground tabular-nums">
            {count > 0 ? `当前生效 ${count} 条` : '尚未导入'}
          </span>
          {message ? <span className="text-success">{message}</span> : null}
          {error ? <span className="text-danger">{error}</span> : null}
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            disabled={count === 0 && !draft}
            onClick={() => {
              setDraft('')
              reset()
            }}
          >
            <RotateCcw className="size-3.5" />
            清除别名
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
