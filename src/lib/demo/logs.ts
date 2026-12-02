import type { LogEntry, LogLevel } from '@/lib/mihomo/types'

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
  'clients4.google.com',
  'api.openai.com',
  'gateway.discord.gg',
  'doubleclick.net',
  'app-measurement.com',
]

const NODES = ['🇭🇰 香港 01 | IPLC 1x', '🇸🇬 新加坡 01 | IPLC', '🇦🇺 悉尼 01 | IPLC']

const RULES = [
  'GeoSite(github)',
  'GeoSite(youtube)',
  'GeoSite(netflix)',
  'DomainSuffix(npmjs.org)',
  'DomainKeyword(telegram)',
  'GeoSite(openai)',
  'Match()',
  'RuleSet(geosite)',
]

let sequence = 0
let port = 51000

const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)] as T

/** One believable log line, weighted so info dominates and warnings stay rare. */
export function randomLog(): LogEntry {
  sequence += 1
  port += 1 + Math.floor(Math.random() * 3)

  const roll = Math.random()
  const host = pick(HOSTS)
  const node = Math.random() > 0.88 ? 'DIRECT' : pick(NODES)
  const rule = pick(RULES)

  if (roll > 0.97) {
    return {
      type: 'error',
      payload: `[TCP] dial ${node} (match ${rule}) error: connect timeout after 5000ms`,
    }
  }
  if (roll > 0.9) {
    return {
      type: 'warning',
      payload: `[UDP] ${host} --> ${pick(NODES)} (match ${rule}) health check failed, retry in 30s`,
    }
  }
  if (roll > 0.78) {
    return {
      type: 'debug',
      payload: `[DNS] ${host} answer 104.${16 + (sequence % 8)}.${sequence % 255}.${(sequence * 7) % 255} in ${8 + (sequence % 20)}ms`,
    }
  }

  const network = Math.random() > 0.85 ? 'UDP' : 'TCP'
  return {
    type: 'info',
    payload: `[${network}] 127.0.0.1:${port} --> ${host}:443 match ${rule} using 🚀 节点选择[${node}]`,
  }
}

/** A short backfill so the page is not empty on first paint; timestamps step back in time. */
export function seedLogs(count = 24): LogEntry[] {
  const now = Date.now()
  return Array.from({ length: count }, (_, index) => ({
    ...randomLog(),
    time: new Date(now - (count - index) * 900).toISOString(),
  }))
}

export const LOG_LEVELS: LogLevel[] = ['debug', 'info', 'warning', 'error']
