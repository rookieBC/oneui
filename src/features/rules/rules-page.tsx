import { Check, ListChecks, Search, X } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'

import { ConnectPrompt } from '@/components/connect-prompt'
import { EmptyState } from '@/components/empty-state'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { VirtualList } from '@/components/virtual-list'
import { useCoreStatus, useIsOnline, useRulesQuery } from '@/hooks/use-mihomo'
import { copyText } from '@/lib/clipboard'
import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'
import type { Rule } from '@/lib/mihomo/types'

import { type RuleGroupId, countGroups, matchesGroup, payloadOf, searchRules } from './rule-utils'

const ROW_HEIGHT = 48

const RULE_GRID = cn(
  'grid items-center gap-3 px-4',
  'grid-cols-[2rem_minmax(0,1fr)_5.5rem]',
  'sm:grid-cols-[2.5rem_8rem_minmax(0,1fr)_9rem] sm:gap-4',
)

/** Type badge colours: matching / proxying / blocking are the ones people scan for. */
function typeTone(type: string): string {
  if (type === 'Match' || type === 'RuleSet') return 'bg-primary/10 text-primary'
  if (type === 'GeoSite' || type === 'GeoIP') return 'bg-muted text-muted-foreground'
  if (type.startsWith('Domain')) return 'bg-success/10 text-success'
  if (type.startsWith('IP') || type.includes('IP')) return 'bg-warning/10 text-warning'
  return 'bg-muted text-muted-foreground'
}

interface RuleRowProps {
  rule: Rule
  index: number
  onCopy: () => void
}

function RuleRow({ rule, index, onCopy }: RuleRowProps) {
  return (
    <div
      onClick={onCopy}
      title={rule.payload ? `复制 ${rule.payload}` : undefined}
      className={cn(
        RULE_GRID,
        'h-full cursor-pointer border-b border-border/40 transition-colors hover:bg-muted/40',
      )}
    >
      <span className="text-right font-mono text-2xs text-muted-foreground/60 tabular-nums">
        {index + 1}
      </span>
      <span
        className={cn(
          'hidden w-fit max-w-full truncate rounded px-1.5 py-0.5 font-mono text-2xs sm:block',
          typeTone(rule.type),
        )}
        title={rule.type}
      >
        {rule.type}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className="truncate font-mono text-xs text-foreground/90" title={rule.payload}>
            {payloadOf(rule)}
          </span>
          {rule.size !== undefined && rule.size > 0 ? (
            <span className="shrink-0 font-mono text-2xs text-muted-foreground tabular-nums">
              {formatNumber(rule.size)} 条
            </span>
          ) : null}
        </span>
        <span
          className={cn('w-fit rounded px-1 font-mono text-2xs sm:hidden', typeTone(rule.type))}
        >
          {rule.type}
        </span>
      </span>
      <span className="truncate text-right text-xs text-muted-foreground" title={rule.proxy}>
        {rule.proxy}
      </span>
    </div>
  )
}

export default function RulesPage() {
  const online = useIsOnline()
  const { loading, error } = useCoreStatus()
  const rulesQuery = useRulesQuery()

  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<RuleGroupId>('all')
  const [copied, setCopied] = useState<string | null>(null)
  const deferredQuery = useDeferredValue(query)

  const rules = useMemo(() => rulesQuery.data ?? [], [rulesQuery.data])
  const counts = useMemo(() => countGroups(rules), [rules])
  const visible = useMemo(
    () =>
      searchRules(
        rules.filter((rule) => matchesGroup(rule, group)),
        deferredQuery,
      ),
    [rules, group, deferredQuery],
  )

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(null), 1600)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = async (rule: Rule) => {
    const text = rule.payload || rule.type
    const ok = await copyText(text)
    setCopied(ok ? text : null)
  }

  if (!online) {
    return <ConnectPrompt error={loading ? undefined : error} />
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <h1 className="sr-only">规则</h1>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div className="flex flex-col gap-2 border-b border-border/60 p-3 sm:flex-row sm:flex-nowrap sm:items-center sm:gap-3 sm:px-4">
          <div className="relative w-full min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索规则内容、类型或策略"
              aria-label="搜索规则"
              className="h-9 pr-9 pl-9 text-xs"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="清空搜索"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div className="-mx-1 overflow-x-auto px-1 sm:mx-0 sm:overflow-visible sm:px-0">
            <Segmented
              ariaLabel="规则类型"
              value={group}
              options={counts.map((item) => ({
                value: item.id,
                label: (
                  <span className="flex items-center gap-1">
                    {item.label}
                    <span className="text-2xs text-muted-foreground/70 tabular-nums">
                      {item.count}
                    </span>
                  </span>
                ),
              }))}
              onChange={setGroup}
            />
          </div>
        </div>

        <div
          className={cn(
            RULE_GRID,
            'hidden border-b border-border/60 bg-muted/30 py-2 text-2xs tracking-wide text-muted-foreground sm:grid',
          )}
        >
          <span className="text-right">#</span>
          <span>类型</span>
          <span>内容</span>
          <span className="text-right">策略</span>
        </div>

        {rules.length === 0 ? (
          <EmptyState
            icon={<ListChecks className="size-5" />}
            title="没有可用的规则"
            description="规则随配置一起加载；如果内核报告规则为空，检查 config.yaml 里的 rules 段。"
            className="m-4 flex-1 border-0 bg-transparent"
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<Search className="size-5" />}
            title="没有匹配的规则"
            description={
              <>
                换个关键词，或
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setGroup('all')
                  }}
                  className="ml-1 text-primary hover:underline"
                >
                  清除筛选
                </button>
                。
              </>
            }
            className="m-4 flex-1 border-0 bg-transparent"
          />
        ) : (
          <VirtualList
            items={visible}
            rowHeight={ROW_HEIGHT}
            getKey={(rule, index) => `${index}-${rule.type}-${rule.payload}`}
            className="min-h-0 flex-1"
            renderRow={(rule, index) => (
              <RuleRow rule={rule} index={index} onCopy={() => void copy(rule)} />
            )}
          />
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/60 px-4 py-2.5 text-2xs text-muted-foreground">
          <span className="tabular-nums">
            {visible.length === rules.length
              ? `${formatNumber(rules.length)} 条规则`
              : `${formatNumber(visible.length)} / ${formatNumber(rules.length)} 条`}
          </span>
          <span className="hidden sm:inline">规则自上而下匹配，命中即停止</span>
          <span className="ml-auto flex items-center gap-1">
            {copied ? (
              <>
                <Check className="size-3 text-success" />
                <span className="text-success">已复制 {copied}</span>
              </>
            ) : (
              '点击任意行复制内容'
            )}
          </span>
        </div>
      </div>
    </div>
  )
}
