import { describe, expect, it } from 'vitest'

import type { Rule } from '@/lib/mihomo/types'

import { countGroups, groupOfRule, matchesGroup, payloadOf, searchRules } from './rule-utils'

function rule(type: Rule['type'], payload = '', proxy = '🚀 节点选择'): Rule {
  return { type, payload, proxy, size: -1 }
}

describe('groupOfRule', () => {
  it('maps rule types onto the filter groups', () => {
    expect(groupOfRule(rule('DomainSuffix'))).toBe('domain')
    expect(groupOfRule(rule('GeoSite'))).toBe('domain')
    expect(groupOfRule(rule('IPCIDR'))).toBe('ip')
    expect(groupOfRule(rule('GeoIP'))).toBe('ip')
    expect(groupOfRule(rule('ProcessName'))).toBe('process')
    expect(groupOfRule(rule('Match'))).toBe('other')
    expect(groupOfRule(rule('RuleSet'))).toBe('other')
  })
})

describe('matchesGroup', () => {
  it('treats "all" as a wildcard and filters otherwise', () => {
    expect(matchesGroup(rule('GeoSite'), 'all')).toBe(true)
    expect(matchesGroup(rule('GeoSite'), 'domain')).toBe(true)
    expect(matchesGroup(rule('GeoSite'), 'ip')).toBe(false)
  })
})

describe('payloadOf', () => {
  it('renders a dash for payload-less rules', () => {
    expect(payloadOf(rule('Match'))).toBe('—')
    expect(payloadOf(rule('DomainSuffix', 'github.com'))).toBe('github.com')
  })
})

describe('searchRules', () => {
  const list = [
    rule('DomainSuffix', 'github.com'),
    rule('DomainSuffix', 'youtube.com', '🌍 国外媒体'),
    rule('GeoSite', 'netflix', '🌍 国外媒体'),
    rule('ProcessName', 'Telegram', '📲 电报消息'),
  ]

  it('returns everything for a blank query', () => {
    expect(searchRules(list, '   ')).toHaveLength(4)
  })

  it('matches payload, type and strategy case-insensitively', () => {
    expect(searchRules(list, 'GITHUB')).toHaveLength(1)
    expect(searchRules(list, '国外媒体')).toHaveLength(2)
    expect(searchRules(list, 'geosite')).toHaveLength(1)
    expect(searchRules(list, 'processname').map((item) => item.payload)).toEqual(['Telegram'])
  })
})

describe('countGroups', () => {
  it('counts each group and keeps the filter order', () => {
    const counts = countGroups([
      rule('DomainSuffix', 'a.com'),
      rule('GeoSite', 'netflix'),
      rule('IPCIDR', '10.0.0.0/8'),
      rule('ProcessName', 'Telegram'),
      rule('Match'),
    ])

    expect(counts.map((item) => [item.id, item.count])).toEqual([
      ['all', 5],
      ['domain', 2],
      ['ip', 1],
      ['process', 1],
      ['other', 1],
    ])
  })

  it('reports zero counts for an empty rule set', () => {
    expect(countGroups([]).every((item) => item.count === 0)).toBe(true)
  })
})
