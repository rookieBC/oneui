import type { ProxyMode } from '@/lib/mihomo/types'

import fixtures from './fixtures.json'

/** JSON fixture types are widened by the bundler; narrow the fields we rely on. */
interface FixtureNode {
  name: string
  type: string
  delay: number
}

interface FixtureGroup {
  name: string
  type: string
  now: string
  all: string[]
}

export const DEMO_NODES = fixtures.nodes as FixtureNode[]
export const DEMO_GROUPS = fixtures.groups as FixtureGroup[]
export const DEMO_CONFIGS = fixtures.configs as Record<string, unknown> & { mode: ProxyMode }
export const DEMO_RULES = fixtures.rules
export const DEMO_PROXY_PROVIDER = fixtures.proxyProvider
export const DEMO_RULE_PROVIDER = fixtures.ruleProvider
