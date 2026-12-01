import type { Rule } from '@/lib/mihomo/types'

export type RuleGroupId = 'all' | 'domain' | 'ip' | 'process' | 'other'

export interface RuleGroup {
  id: RuleGroupId
  label: string
  types: string[]
}

const DOMAIN_TYPES = ['Domain', 'DomainSuffix', 'DomainKeyword', 'DomainRegex', 'GeoSite']
const IP_TYPES = ['IPCIDR', 'IPASN', 'GeoIP', 'SrcIPCIDR', 'SrcGeoIP', 'DstIPCIDR', 'DstGeoIP']
const PROCESS_TYPES = ['Process', 'ProcessName', 'ProcessPath', 'ProcessPathRegex']

export const RULE_GROUPS: RuleGroup[] = [
  { id: 'all', label: '全部', types: [] },
  { id: 'domain', label: '域名', types: DOMAIN_TYPES },
  { id: 'ip', label: 'IP', types: IP_TYPES },
  { id: 'process', label: '进程', types: PROCESS_TYPES },
  { id: 'other', label: '其它', types: [] },
]

export function groupOfRule(rule: Rule): RuleGroupId {
  if (DOMAIN_TYPES.includes(rule.type)) return 'domain'
  if (IP_TYPES.includes(rule.type)) return 'ip'
  if (PROCESS_TYPES.includes(rule.type)) return 'process'
  return 'other'
}

export function matchesGroup(rule: Rule, group: RuleGroupId): boolean {
  return group === 'all' || groupOfRule(rule) === group
}

/** Payload shown for rules that legitimately have none (`MATCH`). */
export function payloadOf(rule: Rule): string {
  return rule.payload || '—'
}

export function searchRules(rules: Rule[], query: string): Rule[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return rules
  return rules.filter((rule) =>
    `${rule.type} ${rule.payload} ${rule.proxy}`.toLowerCase().includes(needle),
  )
}

export interface RuleGroupCount {
  id: RuleGroupId
  label: string
  count: number
}

export function countGroups(rules: Rule[]): RuleGroupCount[] {
  const counts = new Map<RuleGroupId, number>()
  for (const rule of rules) {
    const id = groupOfRule(rule)
    counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return RULE_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    count: group.id === 'all' ? rules.length : (counts.get(group.id) ?? 0),
  }))
}
