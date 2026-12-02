import { ArrowRight, Unplug } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { aliasName } from '@/lib/aliases'
import { formatBytes, formatDateTime, formatDuration } from '@/lib/format'
import { useAliasesStore } from '@/stores/aliases'
import type { Connection } from '@/lib/mihomo/types'

import { durationOf, groupOf, hostOf, networkOf, nodeOf, ruleTextOf } from './connection-utils'

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-2xs text-muted-foreground">{label}</span>
      <span className="font-mono text-xs break-all text-foreground/90">{value}</span>
    </div>
  )
}

interface ConnectionDetailSheetProps {
  connection: Connection | null
  now: number
  onOpenChange: (open: boolean) => void
  onClose: (id: string) => void
  closing: boolean
}

export function ConnectionDetailSheet({
  connection,
  now,
  onOpenChange,
  onClose,
  closing,
}: ConnectionDetailSheetProps) {
  const aliases = useAliasesStore((state) => state.aliases)
  return (
    <Sheet
      open={Boolean(connection)}
      onOpenChange={onOpenChange}
      side="right"
      title={connection ? hostOf(connection) : '连接详情'}
      description={connection ? `${networkOf(connection)} · ${ruleTextOf(connection)}` : undefined}
    >
      {connection ? (
        <>
          <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-4">
            <section className="flex flex-col gap-3">
              <h3 className="text-2xs tracking-widest text-muted-foreground">代理链路</h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {connection.chains.length > 0 ? (
                  connection.chains.map((chain, index) => {
                    const label = index === 0 ? (aliasName(aliases, chain) ?? chain) : chain
                    return (
                      <span key={`${chain}-${index}`} className="flex items-center gap-1.5">
                        {index > 0 ? (
                          <ArrowRight className="size-3 text-muted-foreground/50" />
                        ) : null}
                        <Badge variant={index === 0 ? 'primary' : 'neutral'}>{label}</Badge>
                      </span>
                    )
                  })
                ) : (
                  <Badge variant="outline">DIRECT</Badge>
                )}
              </div>
              <div className="flex flex-wrap gap-2 text-2xs text-muted-foreground">
                <span>节点 {aliasName(aliases, nodeOf(connection))}</span>
                {groupOf(connection) ? <span>· 分组 {groupOf(connection)}</span> : null}
              </div>
            </section>

            <section className="grid grid-cols-2 gap-4">
              <Field label="下载" value={formatBytes(connection.download)} />
              <Field label="上传" value={formatBytes(connection.upload)} />
              <Field label="已持续" value={formatDuration(durationOf(connection, now))} />
              <Field label="建立于" value={formatDateTime(connection.start)} />
            </section>

            <section className="flex flex-col gap-3">
              <h3 className="text-2xs tracking-widest text-muted-foreground">路径</h3>
              <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-muted/20 p-3">
                <Field
                  label="来源"
                  value={`${connection.metadata.sourceIP ?? '—'}:${connection.metadata.sourcePort ?? '—'}`}
                />
                <Field
                  label="目标"
                  value={`${connection.metadata.destinationIP ?? '—'}:${connection.metadata.destinationPort ?? '—'}`}
                />
                {connection.metadata.host ? (
                  <Field label="域名" value={connection.metadata.host} />
                ) : null}
                <Field label="规则" value={ruleTextOf(connection)} />
                {connection.metadata.inboundName ? (
                  <Field
                    label="入站"
                    value={`${connection.metadata.inboundName}${connection.metadata.inboundPort ? `:${connection.metadata.inboundPort}` : ''}`}
                  />
                ) : null}
              </div>
            </section>

            {connection.metadata.processPath ? (
              <section className="flex flex-col gap-3">
                <h3 className="text-2xs tracking-widest text-muted-foreground">进程</h3>
                <p className="font-mono text-xs break-all text-muted-foreground">
                  {connection.metadata.processPath}
                </p>
              </section>
            ) : null}
          </div>

          <div className="border-t border-border/60 p-4">
            <Button
              variant="danger"
              className="w-full"
              isLoading={closing}
              onClick={() => onClose(connection.id)}
            >
              <Unplug className="size-4" />
              断开此连接
            </Button>
          </div>
        </>
      ) : null}
    </Sheet>
  )
}
