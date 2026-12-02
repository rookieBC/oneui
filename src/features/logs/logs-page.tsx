import { ArrowDownToLine, Download, Pause, Play, Search, Trash2, X } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'

import { ConnectPrompt } from '@/components/connect-prompt'
import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { useCoreStatus, useIsOnline } from '@/hooks/use-mihomo'
import { type LogStream, useLogStream } from '@/hooks/use-mihomo-streams'
import { copyText } from '@/lib/clipboard'
import { cn } from '@/lib/cn'
import { formatNumber, formatTime } from '@/lib/format'
import type { LogLevel } from '@/lib/mihomo/types'

const LEVEL_TONE: Record<LogLevel, string> = {
  debug: 'text-muted-foreground/70',
  info: 'text-foreground/85',
  warning: 'text-warning',
  error: 'text-danger',
}

const LEVEL_LABEL: Record<LogLevel, string> = {
  debug: '调试',
  info: '信息',
  warning: '警告',
  error: '错误',
}

type LevelFilter = LogLevel | 'all'

/** Colour the bracketed protocol tag so scanning stays easy in a wall of text. */
function LogLine({ level, at, payload }: { level: LogLevel; at: number; payload: string }) {
  return (
    <div className="flex gap-3 border-b border-border/30 px-4 py-1.5 font-mono text-2xs leading-relaxed hover:bg-muted/30">
      <span className="shrink-0 text-muted-foreground/50 tabular-nums">
        {formatTime(new Date(at).toISOString())}
      </span>
      <span
        className={cn(
          'w-9 shrink-0 text-center uppercase',
          level === 'error'
            ? 'text-danger'
            : level === 'warning'
              ? 'text-warning'
              : 'text-muted-foreground/60',
        )}
      >
        {level === 'warning' ? 'warn' : level}
      </span>
      <span className={cn('min-w-0 flex-1 break-words', LEVEL_TONE[level])}>{payload}</span>
    </div>
  )
}

function useAutoScroll(stream: LogStream, lastId: number) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [atBottom, setAtBottom] = useState(true)

  useEffect(() => {
    const element = ref.current
    if (!element || !lastId || stream.paused || !atBottom) return
    element.scrollTop = element.scrollHeight
  }, [lastId, stream.paused, atBottom])

  const onScroll = () => {
    const element = ref.current
    if (!element) return
    setAtBottom(element.scrollHeight - element.scrollTop - element.clientHeight < 24)
  }

  const scrollToBottom = () => {
    const element = ref.current
    if (!element) return
    element.scrollTop = element.scrollHeight
    setAtBottom(true)
  }

  return { ref, atBottom, onScroll, scrollToBottom }
}

export default function LogsPage() {
  const online = useIsOnline()
  const { loading, error } = useCoreStatus()
  const stream = useLogStream(online)

  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<LevelFilter>('all')
  const [frozenAt, setFrozenAt] = useState<number | null>(null)
  const deferredQuery = useDeferredValue(query)

  // Pausing freezes the view without stopping the stream: lines keep arriving,
  // they just aren't rendered until the user resumes.
  const snapshot = frozenAt === null ? stream.entries : stream.entries.slice(0, frozenAt)
  const paused = frozenAt !== null

  const filtered = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase()
    return snapshot.filter((entry) => {
      if (level !== 'all' && entry.level !== level) return false
      if (!needle) return true
      return entry.payload.toLowerCase().includes(needle)
    })
  }, [snapshot, level, deferredQuery])

  const counts = useMemo(() => {
    const base: Record<LevelFilter, number> = {
      all: snapshot.length,
      debug: 0,
      info: 0,
      warning: 0,
      error: 0,
    }
    for (const entry of snapshot) base[entry.level] += 1
    return base
  }, [snapshot])

  const { ref, atBottom, onScroll, scrollToBottom } = useAutoScroll(
    stream,
    filtered[filtered.length - 1]?.id ?? 0,
  )

  const togglePause = () => setFrozenAt(paused ? null : stream.entries.length)

  const exportLogs = () => {
    const text = filtered
      .map(
        (entry) =>
          `${formatTime(new Date(entry.at).toISOString())} ${entry.level} ${entry.payload}`,
      )
      .join('\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `oneui-logs-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.log`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (!online) {
    return <ConnectPrompt error={loading ? undefined : error} />
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <h1 className="sr-only">日志</h1>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div className="flex flex-col gap-2 border-b border-border/60 p-3 sm:flex-row sm:flex-nowrap sm:items-center sm:gap-3 sm:px-4">
          <div className="relative w-full min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="过滤日志内容，例如 dial、DNS、某条域名"
              aria-label="过滤日志"
              className="h-9 pr-9 pl-9 text-xs"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="清空过滤"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div className="-mx-1 overflow-x-auto px-1 sm:mx-0 sm:overflow-visible sm:px-0">
            <Segmented
              ariaLabel="日志级别"
              value={level}
              options={(['all', 'debug', 'info', 'warning', 'error'] as LevelFilter[]).map(
                (value) => ({
                  value,
                  label: (
                    <span className="flex items-center gap-1">
                      {value === 'all' ? '全部' : LEVEL_LABEL[value]}
                      <span className="hidden text-2xs text-muted-foreground/70 tabular-nums sm:inline">
                        {counts[value]}
                      </span>
                    </span>
                  ),
                }),
              )}
              onChange={setLevel}
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={togglePause}>
              {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
              <span className="hidden sm:inline">{paused ? '继续' : '暂停'}</span>
              <span className="sr-only sm:hidden">{paused ? '继续' : '暂停'}</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                stream.clear()
                setFrozenAt(null)
              }}
              disabled={stream.entries.length === 0}
            >
              <Trash2 className="size-3.5" />
              <span className="hidden sm:inline">清空</span>
              <span className="sr-only sm:hidden">清空</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={exportLogs} disabled={filtered.length === 0}>
              <Download className="size-3.5" />
              <span className="hidden sm:inline">导出</span>
              <span className="sr-only sm:hidden">导出</span>
            </Button>
          </div>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Search className="size-5" />}
              title={snapshot.length === 0 ? '还没有日志' : '没有匹配的日志'}
              description={
                snapshot.length === 0
                  ? '内核输出日志后会实时出现在这里；日志级别由 config.yaml 的 log-level 决定。'
                  : '换个关键词或级别，或者清空过滤条件。'
              }
              className="m-4 flex-1 border-0 bg-transparent"
            />
          ) : (
            <div
              ref={ref}
              onScroll={onScroll}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
            >
              {filtered.map((entry) => (
                <LogLine key={entry.id} level={entry.level} at={entry.at} payload={entry.payload} />
              ))}
            </div>
          )}

          {!atBottom || paused ? (
            <button
              type="button"
              onClick={() => {
                if (paused) setFrozenAt(null)
                scrollToBottom()
              }}
              className={cn(
                'absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-2xs shadow-popover',
                'hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none',
                paused ? 'text-warning' : 'text-muted-foreground',
              )}
            >
              {paused ? <Play className="size-3" /> : <ArrowDownToLine className="size-3" />}
              {paused ? '已暂停，继续并跳到最新' : '已暂停滚动，跳到最新'}
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/60 px-4 py-2.5 text-2xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span
              className={cn(
                'size-1.5 rounded-full',
                stream.status === 'open' ? 'bg-success' : 'bg-muted-foreground/50',
              )}
            />
            {paused ? '已暂停' : stream.status === 'open' ? '实时' : '未连接'}
          </span>
          <span className="tabular-nums">
            {filtered.length === snapshot.length
              ? `${formatNumber(snapshot.length)} 行`
              : `${formatNumber(filtered.length)} / ${formatNumber(snapshot.length)} 行`}
          </span>
          <span className="hidden sm:inline">缓冲上限 500 行，超出后丢弃最旧</span>
          <button
            type="button"
            onClick={() => void copyText(filtered.map((entry) => entry.payload).join('\n'))}
            className="ml-auto transition-colors hover:text-foreground"
            disabled={filtered.length === 0}
          >
            复制当前结果
          </button>
        </div>
      </div>
    </div>
  )
}
