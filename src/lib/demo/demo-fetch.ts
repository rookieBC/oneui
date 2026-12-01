import type { ConfigSummary, DelayHistory, Proxy } from '@/lib/mihomo/types'

import { clearDemoConnections, demoConnectionsSnapshot, removeDemoConnection } from './connections'
import {
  DEMO_CONFIGS,
  DEMO_GROUPS,
  DEMO_NODES,
  DEMO_PROXY_PROVIDER,
  DEMO_RULE_PROVIDER,
  DEMO_RULES,
} from './fixtures'

interface DemoState {
  proxies: Record<string, Proxy>
  configs: ConfigSummary
  baseDelays: Map<string, number>
  proxyProviderUpdatedAt: number
  ruleProviderUpdatedAt: number
}

let state: DemoState | null = null

function buildState(): DemoState {
  const proxies: Record<string, Proxy> = {}
  const baseDelays = new Map<string, number>()

  for (const node of DEMO_NODES) {
    baseDelays.set(node.name, node.delay)
    proxies[node.name] = {
      name: node.name,
      type: node.type,
      udp: true,
      alive: node.delay > 0,
      history: node.delay > 0 ? [{ time: new Date().toISOString(), delay: node.delay }] : [],
    }
  }

  proxies.DIRECT = { name: 'DIRECT', type: 'Direct', udp: true, alive: true, history: [] }
  proxies.REJECT = { name: 'REJECT', type: 'Reject', udp: false, alive: true, history: [] }

  for (const group of DEMO_GROUPS) {
    const now = proxies[group.now]
    proxies[group.name] = {
      name: group.name,
      type: group.type,
      all: [...group.all],
      now: group.now,
      history: now?.history ?? [],
      alive: true,
      udp: true,
    }
  }

  return {
    proxies,
    configs: { ...(DEMO_CONFIGS as ConfigSummary) },
    baseDelays,
    proxyProviderUpdatedAt: Date.now() - 3_600_000,
    ruleProviderUpdatedAt: Date.now() - 7_200_000,
  }
}

function getState(): DemoState {
  if (!state) state = buildState()
  return state
}

const jitter = () => Math.floor(Math.random() * 60) - 20

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}

function noContent(): Response {
  return new Response(null, { status: 204 })
}

function testNode(current: DemoState, name: string): number {
  const node = current.proxies[name]
  if (!node || node.type === 'Direct' || node.type === 'Reject') return 0

  const base = current.baseDelays.get(name) ?? 300
  const delay = base === 0 ? 0 : Math.max(30, base + jitter())
  const history: DelayHistory[] = [
    ...(node.history ?? []).slice(-9),
    {
      time: new Date().toISOString(),
      delay,
    },
  ]
  node.history = history
  node.alive = delay > 0
  return delay
}

function readBody(init?: RequestInit): Record<string, unknown> {
  if (typeof init?.body !== 'string') return {}
  try {
    return JSON.parse(init.body) as Record<string, unknown>
  } catch {
    return {}
  }
}

function requestPath(input: RequestInfo | URL): URL {
  if (typeof input === 'string') return new URL(input)
  if (input instanceof URL) return new URL(input.toString())
  return new URL(input.url)
}

/**
 * In-memory implementation of the mihomo REST API used by demo mode.
 * Injected as `fetchImpl`, so the real client — and every hook — stays intact.
 */
export async function demoFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  // A tiny delay keeps loading states and optimistic updates observable.
  await new Promise((resolve) => setTimeout(resolve, 40))

  const url = requestPath(input)
  const method = (init?.method ?? 'GET').toUpperCase()
  const pathname = decodeURIComponent(url.pathname)
  const current = getState()

  if (pathname === '/version') return json({ version: 'v1.19.6', meta: true })

  if (pathname === '/configs' && method === 'GET') return json(current.configs)
  if (pathname === '/configs' && method === 'PATCH') {
    const patch = readBody(init) as Record<string, unknown>
    const { tun, ...rest } = patch
    Object.assign(current.configs, rest)
    if (tun && typeof tun === 'object') {
      const config = current.configs as Record<string, unknown>
      config.tun = {
        ...(config.tun as Record<string, unknown>),
        ...(tun as Record<string, unknown>),
      }
    }
    return noContent()
  }
  if (pathname === '/configs') return noContent()

  if (pathname === '/proxies' && method === 'GET') return json({ proxies: current.proxies })

  const proxyMatch = pathname.match(/^\/proxies\/(.+?)\/delay$/)
  if (proxyMatch) {
    const name = proxyMatch[1] ?? ''
    return json({ delay: testNode(current, name) })
  }

  const selectMatch = pathname.match(/^\/proxies\/(.+)$/)
  if (selectMatch && method === 'PUT') {
    const name = selectMatch[1] ?? ''
    const group = current.proxies[name]
    if (!group?.all) return json({ message: 'Not a group' }, 400)
    const next = readBody(init).name
    if (typeof next !== 'string' || !group.all.includes(next)) {
      return json({ message: 'Invalid proxy' }, 400)
    }
    group.now = next
    return noContent()
  }

  const groupDelayMatch = pathname.match(/^\/group\/(.+?)\/delay$/)
  if (groupDelayMatch) {
    const group = current.proxies[groupDelayMatch[1] ?? '']
    if (!group?.all) return json({ message: 'Not Found' }, 404)
    const delays: Record<string, number> = {}
    for (const member of group.all) {
      if (!current.proxies[member]) continue
      delays[member] = testNode(current, member)
    }
    if (group.now && current.proxies[group.now]) {
      group.history = current.proxies[group.now]?.history ?? []
    }
    return json(delays)
  }

  if (pathname === '/providers/proxies') {
    return json({
      providers: {
        [DEMO_PROXY_PROVIDER.name]: {
          ...DEMO_PROXY_PROVIDER,
          proxies: DEMO_NODES.map((node) => current.proxies[node.name]),
          updatedAt: new Date(current.proxyProviderUpdatedAt).toISOString(),
          subscriptionInfo: {
            Upload: DEMO_PROXY_PROVIDER.upload,
            Download: DEMO_PROXY_PROVIDER.download,
            Total: DEMO_PROXY_PROVIDER.total,
            Expire: Math.floor((Date.now() + DEMO_PROXY_PROVIDER.expireDays * 86_400_000) / 1000),
          },
        },
      },
    })
  }

  const healthMatch = pathname.match(/^\/providers\/proxies\/(.+?)\/healthcheck$/)
  if (healthMatch && method === 'GET') {
    const delays: Record<string, number> = {}
    for (const node of DEMO_NODES) {
      delays[node.name] = testNode(current, node.name)
    }
    return json(delays)
  }
  if (pathname.startsWith('/providers/proxies/') && method === 'PUT') {
    // Simulate a subscription pull: refresh every node's latency and the timestamp.
    for (const node of DEMO_NODES) testNode(current, node.name)
    current.proxyProviderUpdatedAt = Date.now()
    return noContent()
  }

  if (pathname === '/providers/rules') {
    return json({
      providers: {
        [DEMO_RULE_PROVIDER.name]: {
          ...DEMO_RULE_PROVIDER,
          updatedAt: new Date(current.ruleProviderUpdatedAt).toISOString(),
        },
      },
    })
  }
  if (pathname.startsWith('/providers/rules/') && method === 'PUT') {
    current.ruleProviderUpdatedAt = Date.now()
    return noContent()
  }
  if (pathname.startsWith('/providers/rules/')) return noContent()

  if (pathname === '/rules') return json({ rules: DEMO_RULES })

  if (pathname === '/connections' && method === 'GET') {
    return json({ ...demoConnectionsSnapshot(), memory: 12_582_912 })
  }
  if (pathname === '/connections' && method === 'DELETE') {
    clearDemoConnections()
    return noContent()
  }
  if (pathname.startsWith('/connections/') && method === 'DELETE') {
    removeDemoConnection(decodeURIComponent(pathname.slice('/connections/'.length)))
    return noContent()
  }

  if (pathname === '/restart' || pathname === '/upgrade/geo') return noContent()

  return json({ message: 'Not Found' }, 404)
}
