/**
 * A dependency-free mock mihomo core for local UI development and screenshots.
 *
 *   pnpm mock            # http://127.0.0.1:9090
 *
 * Then connect OneUI to 127.0.0.1:9090 (empty secret). It implements the subset
 * of the API used by the UI: version, configs, proxies, rules, providers,
 * connections plus the /traffic, /memory, /connections and /logs WebSocket streams.
 */
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'

import fixtures from '../src/lib/demo/fixtures.json' with { type: 'json' }

const PORT = Number(process.env.MOCK_PORT ?? 9090)
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'

const NODES = fixtures.nodes

const PROXIES = Object.fromEntries(
  NODES.map(({ name, type, delay }) => [
    name,
    {
      name,
      type,
      udp: true,
      alive: delay > 0,
      history: delay > 0 ? [{ time: new Date().toISOString(), delay }] : [],
    },
  ]),
)

PROXIES.DIRECT = { name: 'DIRECT', type: 'Direct', udp: true, alive: true, history: [] }
PROXIES.REJECT = { name: 'REJECT', type: 'Reject', udp: false, alive: true, history: [] }

const GROUPS = fixtures.groups

for (const group of GROUPS) {
  const node = PROXIES[group.now]
  PROXIES[group.name] = {
    name: group.name,
    type: group.type,
    all: group.all,
    now: group.now,
    history: node?.history ?? [],
    alive: true,
    udp: true,
  }
}

const configs = { ...fixtures.configs }

let proxyProviderUpdatedAt = Date.now() - 3_600_000
let ruleProviderUpdatedAt = Date.now() - 7_200_000

const RULES = fixtures.rules

const HOSTS = [
  'api.github.com',
  'github.githubassets.com',
  'www.youtube.com',
  'netflix.com',
  'cdn.jsdelivr.net',
  'registry.npmjs.org',
  'api.telegram.org',
  'clients4.google.com',
  'fonts.gstatic.com',
  'www.figma.com',
  'gateway.discord.gg',
  'api.openai.com',
  'www.notion.so',
]

const PROCESSES = [
  '/Applications/Safari.app/Contents/MacOS/Safari',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Visual Studio Code.app/Contents/MacOS/Electron',
  '/Applications/Spotify.app/Contents/MacOS/Spotify',
  '/usr/local/bin/curl',
  '/opt/homebrew/bin/git',
]

const RULE_RULES = [
  { match: /github/, rule: 'GeoSite', payload: 'github' },
  { match: /youtube|ytimg/, rule: 'GeoSite', payload: 'youtube' },
  { match: /netflix|nflx/, rule: 'GeoSite', payload: 'netflix' },
  { match: /npmjs/, rule: 'DomainSuffix', payload: 'npmjs.org' },
  { match: /telegram/, rule: 'DomainKeyword', payload: 'telegram' },
  { match: /discord/, rule: 'DomainSuffix', payload: 'discord.gg' },
  { match: /openai/, rule: 'GeoSite', payload: 'openai' },
  { match: /figma|notion|gstatic/, rule: 'GeoSite', payload: 'google' },
]

function ruleForHost(host) {
  const hit = RULE_RULES.find((entry) => entry.match.test(host))
  return hit ?? { rule: 'Match', payload: '' }
}

const NODE_CHAINS = [
  ['🇭🇰 香港 01 | IPLC 1x', '🚀 节点选择'],
  ['🇸🇬 新加坡 01 | IPLC', '🚀 节点选择'],
  ['🇦🇺 悉尼 01 | IPLC', '🚀 节点选择'],
]

function chainFor(host) {
  if (/sentry|twimg/.test(host) && Math.random() < 0.7) return ['REJECT']
  if (Math.random() < 0.12) return ['DIRECT']
  return pick(NODE_CHAINS)
}

const pick = (items) => items[Math.floor(Math.random() * items.length)]

let connectionSeq = 0
let downloadTotal = 184_000_000
let uploadTotal = 32_000_000

function createConnection(ageMs = 0) {
  connectionSeq += 1
  const host = pick(HOSTS)
  const chains = chainFor(host)
  const blocked = chains[0] === 'REJECT'
  const rule = ruleForHost(host)
  return {
    id: `mock-${connectionSeq}`,
    metadata: {
      network: pick(['tcp', 'tcp', 'tcp', 'udp']),
      type: 'HTTP',
      sourceIP: '127.0.0.1',
      destinationIP: `104.16.${connectionSeq % 255}.${(connectionSeq * 7) % 255}`,
      sourcePort: String(51000 + (connectionSeq % 4000)),
      destinationPort: '443',
      host,
      processPath: pick(PROCESSES),
      dnsMode: 'fake-ip',
      inboundName: 'mixed',
    },
    upload: blocked ? 0 : Math.round(Math.random() * 200_000),
    download: blocked ? 0 : Math.round(Math.random() * 5_000_000),
    start: new Date(Date.now() - ageMs).toISOString(),
    chains,
    rule: rule.rule,
    rulePayload: rule.payload,
  }
}

let connections = Array.from({ length: 42 }, (_, index) => createConnection((index + 1) * 47_000))

function tickConnections() {
  const kept = []
  for (const connection of connections) {
    const age = Date.now() - new Date(connection.start).getTime()
    const lifetime = connection.chains[0] === 'REJECT' ? 25_000 : 240_000
    if (age > lifetime && Math.random() < 0.06) continue
    const down = connection.download + Math.round(Math.random() * 180_000)
    const up = connection.upload + Math.round(Math.random() * 12_000)
    downloadTotal += down - connection.download
    uploadTotal += up - connection.upload
    kept.push({ ...connection, download: down, upload: up })
  }
  if (Math.random() < 0.55) kept.unshift(createConnection(0))
  connections = kept.slice(0, 120)
}

const jitter = () => Math.floor(Math.random() * 60) - 20

function sendJson(response, data, status = 200) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  response.end(JSON.stringify(data))
  return true
}

function handleApi(request, response) {
  response.setHeader('Access-Control-Allow-Origin', '*')
  response.setHeader('Access-Control-Allow-Headers', '*')
  response.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS')
  if (request.method === 'OPTIONS') {
    response.writeHead(204)
    response.end()
    return true
  }

  const { pathname } = new URL(request.url ?? '/', `http://${request.headers.host}`)

  if (pathname === '/version') return sendJson(response, { version: 'v1.19.6', meta: true })
  if (pathname === '/configs' && request.method === 'GET') return sendJson(response, configs)
  if (pathname === '/configs') {
    // PATCH /configs is the write path the UI uses for mode / TUN; PUT is a reload.
    if (request.method !== 'PATCH') return sendJson(response, null, 204)
    let body = ''
    request.on('data', (chunk) => (body += chunk))
    request.on('end', () => {
      try {
        const patch = JSON.parse(body || '{}')
        for (const [key, value] of Object.entries(patch)) {
          configs[key] =
            value && typeof value === 'object' && !Array.isArray(value)
              ? { ...(configs[key] ?? {}), ...value }
              : value
        }
        sendJson(response, null, 204)
      } catch {
        sendJson(response, { message: 'invalid body' }, 400)
      }
    })
    return true
  }
  if (pathname === '/proxies') return sendJson(response, { proxies: PROXIES })
  if (pathname === '/providers/proxies') {
    return sendJson(response, {
      providers: {
        [fixtures.proxyProvider.name]: {
          name: fixtures.proxyProvider.name,
          type: fixtures.proxyProvider.type,
          vehicleType: fixtures.proxyProvider.vehicleType,
          proxies: NODES.map(({ name }) => PROXIES[name]),
          updatedAt: new Date(proxyProviderUpdatedAt).toISOString(),
          subscriptionInfo: {
            Upload: fixtures.proxyProvider.upload,
            Download: fixtures.proxyProvider.download,
            Total: fixtures.proxyProvider.total,
            Expire: Math.floor(
              (Date.now() + fixtures.proxyProvider.expireDays * 86_400_000) / 1000,
            ),
          },
        },
      },
    })
  }
  if (pathname === '/providers/rules') {
    return sendJson(response, {
      providers: {
        [fixtures.ruleProvider.name]: {
          ...fixtures.ruleProvider,
          updatedAt: new Date(ruleProviderUpdatedAt).toISOString(),
        },
      },
    })
  }
  const healthMatch = pathname.match(/^\/providers\/proxies\/(.+?)\/healthcheck$/)
  if (healthMatch) {
    const delays = {}
    for (const node of NODES) {
      const base = node.delay
      const delay = base === 0 ? 0 : Math.max(30, base + jitter())
      delays[node.name] = delay
      const proxy = PROXIES[node.name]
      if (proxy) {
        proxy.history = [
          ...(proxy.history ?? []).slice(-9),
          { time: new Date().toISOString(), delay },
        ]
      }
    }
    return sendJson(response, delays)
  }

  const proxyProviderMatch = pathname.match(/^\/providers\/proxies\/(.+)$/)
  if (proxyProviderMatch && request.method === 'PUT') {
    // 模拟订阅拉取：节点延迟刷新 + updatedAt 前移
    for (const node of NODES) {
      const proxy = PROXIES[node.name]
      if (!proxy) continue
      const delay = node.delay === 0 ? 0 : Math.max(30, node.delay + jitter())
      proxy.history = [
        ...(proxy.history ?? []).slice(-9),
        { time: new Date().toISOString(), delay },
      ]
    }
    proxyProviderUpdatedAt = Date.now()
    return sendJson(response, null, 204)
  }

  const ruleProviderMatch = pathname.match(/^\/providers\/rules\/(.+)$/)
  if (ruleProviderMatch && request.method === 'PUT') {
    ruleProviderUpdatedAt = Date.now()
    return sendJson(response, null, 204)
  }

  if (pathname === '/rules') return sendJson(response, { rules: RULES })
  if (pathname === '/connections' && request.method === 'GET') {
    return sendJson(response, {
      downloadTotal,
      uploadTotal,
      connections,
      memory: 12_582_912,
    })
  }
  if (pathname === '/connections' && request.method === 'DELETE') {
    connections = []
    return sendJson(response, null, 204)
  }
  if (pathname.startsWith('/connections/') && request.method === 'DELETE') {
    const id = decodeURIComponent(pathname.slice('/connections/'.length))
    connections = connections.filter((connection) => connection.id !== id)
    return sendJson(response, null, 204)
  }

  if (pathname === '/restart' && request.method === 'POST') {
    return sendJson(response, null, 204)
  }
  if (pathname === '/upgrade/geo' && request.method === 'POST') {
    return sendJson(response, null, 204)
  }

  const proxyMatch = pathname.match(/^\/proxies\/(.+)$/)
  if (proxyMatch && request.method === 'PUT') {
    const name = decodeURIComponent(proxyMatch[1])
    let body = ''
    request.on('data', (chunk) => (body += chunk))
    request.on('end', () => {
      const group = PROXIES[name]
      if (!group?.all) return sendJson(response, { message: 'not a group' }, 400)
      try {
        group.now = JSON.parse(body).name
      } catch {
        return sendJson(response, { message: 'invalid body' }, 400)
      }
      sendJson(response, null, 204)
    })
    return true
  }

  const delayMatch = pathname.match(/^\/group\/(.+)\/delay$/)
  if (delayMatch) {
    const group = PROXIES[decodeURIComponent(delayMatch[1])]
    if (!group?.all) return sendJson(response, { message: 'not found' }, 404)
    const result = {}
    for (const member of group.all) {
      const node = PROXIES[member]
      if (!node || member === 'DIRECT' || member === 'REJECT') continue
      const base = NODES.find((candidate) => candidate.name === member)?.delay ?? 300
      const delay = base === 0 ? 0 : Math.max(30, base + jitter())
      result[member] = delay
      node.history = [...(node.history ?? []).slice(-9), { time: new Date().toISOString(), delay }]
    }
    return sendJson(response, result)
  }

  return false
}

const server = createServer((request, response) => {
  if (handleApi(request, response)) return
  sendJson(response, { message: 'Not Found' }, 404)
})

function sendWebSocketJson(socket, data) {
  const payload = Buffer.from(JSON.stringify(data))
  const frame =
    payload.length < 126
      ? Buffer.from([0x81, payload.length])
      : Buffer.from([0x81, 126, payload.length >> 8, payload.length & 255])
  socket.write(Buffer.concat([frame, payload]))
}

server.on('upgrade', (request, socket) => {
  const key = request.headers['sec-websocket-key']
  const accept = createHash('sha1')
    .update(key + GUID)
    .digest('base64')
  socket.write(
    [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${accept}`,
      '',
      '',
    ].join('\r\n'),
  )

  const { pathname } = new URL(request.url ?? '/', `http://${request.headers.host}`)
  let tick = 0
  const timer = setInterval(() => {
    tick += 1
    if (pathname === '/traffic') {
      sendWebSocketJson(socket, {
        down:
          240_000 + Math.round(Math.sin(tick / 3) * 120_000) + Math.round(Math.random() * 40_000),
        up: 40_000 + Math.round(Math.cos(tick / 4) * 25_000) + Math.round(Math.random() * 8_000),
      })
    } else if (pathname === '/memory') {
      sendWebSocketJson(socket, { inuse: 12_582_912 + tick * 1024 })
    } else if (pathname === '/connections') {
      tickConnections()
      sendWebSocketJson(socket, {
        downloadTotal,
        uploadTotal,
        connections,
        memory: 12_582_912,
      })
    } else if (pathname === '/logs') {
      const host = pick(HOSTS)
      const node = pick(NODE_CHAINS)[0]
      const roll = Math.random()
      let type = 'info'
      let payload = `[TCP] 127.0.0.1:${51000 + tick} --> ${host}:443 match GeoSite(github) using 🚀 节点选择[${node}]`
      if (roll > 0.96) {
        type = 'error'
        payload = `[TCP] dial ${node} (match GeoSite(github)) error: connect timeout after 5000ms`
      } else if (roll > 0.88) {
        type = 'warning'
        payload = `[UDP] ${host} --> ${node} health check failed, retry in 30s`
      } else if (roll > 0.74) {
        type = 'debug'
        payload = `[DNS] ${host} answer 104.16.${tick % 255}.${(tick * 7) % 255} in ${10 + (tick % 30)}ms`
      }
      sendWebSocketJson(socket, { type, payload })
    }
  }, 1000)

  socket.on('close', () => clearInterval(timer))
  socket.on('error', () => clearInterval(timer))
})

server.listen(PORT, () => {
  console.log(`mock mihomo listening on http://127.0.0.1:${PORT}`)
})
