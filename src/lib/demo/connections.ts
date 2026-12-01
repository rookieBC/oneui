import type { Connection } from '@/lib/mihomo/types'

/** Hosts / processes / rules used by the demo connections. Kept believable, not random noise. */
const HOSTS = [
  'api.github.com',
  'github.githubassets.com',
  'www.youtube.com',
  'i.ytimg.com',
  'netflix.com',
  'occ-0-2851-3648.1.nflxso.net',
  'cdn.jsdelivr.net',
  'registry.npmjs.org',
  'api.telegram.org',
  'abs.twimg.com',
  'clients4.google.com',
  'fonts.gstatic.com',
  'www.figma.com',
  'static.figma.com',
  'discord.com',
  'gateway.discord.gg',
  'sentry.io',
  'api.openai.com',
  'chat.openai.com',
  'www.notion.so',
]

const PROCESSES = [
  '/Applications/Safari.app/Contents/MacOS/Safari',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Visual Studio Code.app/Contents/MacOS/Electron',
  '/Applications/Spotify.app/Contents/MacOS/Spotify',
  '/Applications/Telegram.app/Contents/MacOS/Telegram',
  '/usr/local/bin/curl',
  '/opt/homebrew/bin/git',
  '/Applications/Figma.app/Contents/MacOS/Figma',
]

/** Rules are derived from the host so the demo table stays self-consistent. */
const RULE_RULES: { match: RegExp; rule: string; payload: string }[] = [
  { match: /github/, rule: 'GeoSite', payload: 'github' },
  { match: /youtube|ytimg/, rule: 'GeoSite', payload: 'youtube' },
  { match: /netflix|nflx/, rule: 'GeoSite', payload: 'netflix' },
  { match: /npmjs/, rule: 'DomainSuffix', payload: 'npmjs.org' },
  { match: /telegram|telegram\.org|discord/, rule: 'DomainKeyword', payload: 'telegram' },
  { match: /openai/, rule: 'GeoSite', payload: 'openai' },
  { match: /figma|notion|gstatic/, rule: 'GeoSite', payload: 'google' },
]

function ruleForHost(host: string): { rule: string; rulePayload: string } {
  const hit = RULE_RULES.find((entry) => entry.match.test(host))
  return hit ? { rule: hit.rule, rulePayload: hit.payload } : { rule: 'Match', rulePayload: '' }
}

const NODE_CHAINS: string[][] = [
  ['🇭🇰 香港 01 | IPLC 1x', '🚀 节点选择'],
  ['🇭🇰 香港 02 | IPLC 1x', '🚀 节点选择'],
  ['🇸🇬 新加坡 01 | IPLC', '🚀 节点选择'],
  ['🇦🇺 悉尼 01 | IPLC', '🚀 节点选择'],
]

/** Tracking-ish hosts may legitimately be rejected; everything else goes through a node. */
function chainFor(host: string): string[] {
  if (/sentry|twimg/.test(host) && Math.random() < 0.7) return ['REJECT']
  if (Math.random() < 0.12) return ['DIRECT']
  return pick(NODE_CHAINS)
}

const NETWORKS = ['tcp', 'tcp', 'tcp', 'udp']

let sequence = 0

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)] as T
}

function createConnection(ageMs = 0): Connection {
  sequence += 1
  const host = pick(HOSTS)
  const chains = chainFor(host)
  const blocked = chains[0] === 'REJECT'

  return {
    id: `demo-${sequence}`,
    metadata: {
      network: pick(NETWORKS),
      type: 'HTTP',
      sourceIP: '127.0.0.1',
      destinationIP: `104.${16 + (sequence % 8)}.${sequence % 255}.${(sequence * 7) % 255}`,
      sourcePort: String(51000 + (sequence % 4000)),
      destinationPort: host.startsWith('api.') ? '443' : '443',
      host,
      processPath: pick(PROCESSES),
      dnsMode: 'fake-ip',
      inboundName: 'mixed',
    },
    upload: blocked ? 0 : Math.round(Math.random() * 220_000),
    download: blocked ? 0 : Math.round(Math.random() * 6_000_000),
    start: new Date(Date.now() - ageMs).toISOString(),
    chains,
    ...ruleForHost(host),
  }
}

/** A believable starting list: mixed ages, mixed sizes, a few rules and chains. */
export function seedConnections(count = 42): Connection[] {
  return Array.from({ length: count }, (_, index) => createConnection((index + 1) * 47_000))
}

/**
 * Advance the demo connections by one tick: traffic grows, new connections open,
 * stale ones close. Used by both the demo stream and the mock kernel.
 */
export function tickConnections(previous: Connection[]): {
  connections: Connection[]
  closed: Connection[]
} {
  const closed: Connection[] = []
  const kept: Connection[] = []

  for (const connection of previous) {
    const age = Date.now() - new Date(connection.start).getTime()
    // Old REJECT/DIRECT connections churn faster; long downloads keep going.
    const lifetime = connection.chains[0] === 'REJECT' ? 25_000 : 240_000
    if (age > lifetime && Math.random() < 0.06) {
      closed.push(connection)
      continue
    }
    kept.push({
      ...connection,
      upload: connection.upload + Math.round(Math.random() * 12_000),
      download: connection.download + Math.round(Math.random() * 180_000),
    })
  }

  if (Math.random() < 0.55) kept.unshift(createConnection(0))

  return { connections: kept.slice(0, 120), closed }
}

export function connectionTotals(connections: Connection[]): {
  downloadTotal: number
  uploadTotal: number
} {
  let downloadTotal = 184_000_000
  let uploadTotal = 32_000_000
  for (const connection of connections) {
    downloadTotal += connection.download
    uploadTotal += connection.upload
  }
  return { downloadTotal, uploadTotal }
}

/**
 * Demo kernels have no server, so the table lives in a module-level store shared by
 * the REST mock (`demo-fetch`) and the stream simulation. Closing a connection in
 * one place is visible in the other, which keeps `?demo` honest.
 */
let store: Connection[] | null = null

export function demoConnections(): Connection[] {
  if (!store) store = seedConnections()
  return store
}

export function tickDemoConnections(): Connection[] {
  store = tickConnections(demoConnections()).connections
  return store
}

export function clearDemoConnections(): void {
  store = []
}

export function removeDemoConnection(id: string): void {
  store = demoConnections().filter((connection) => connection.id !== id)
}

export function demoConnectionsSnapshot(): {
  connections: Connection[]
  downloadTotal: number
  uploadTotal: number
} {
  const connections = demoConnections()
  return { connections, ...connectionTotals(connections) }
}
