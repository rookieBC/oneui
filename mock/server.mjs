/**
 * A dependency-free mock mihomo core for local UI development and screenshots.
 *
 *   pnpm mock            # http://127.0.0.1:9090
 *
 * Then connect OneUI to 127.0.0.1:9090 (empty secret). It implements the subset
 * of the API used by the UI: version, configs, proxies, rules, providers,
 * connections plus the /traffic and /memory WebSocket streams.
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

const RULES = fixtures.rules

const connections = Array.from({ length: 42 }, (_, index) => ({
  id: `mock-${index}`,
  metadata: {
    network: index % 3 === 0 ? 'udp' : 'tcp',
    type: 'HTTP',
    sourceIP: '127.0.0.1',
    destinationIP: '104.16.132.229',
    sourcePort: String(51000 + index),
    destinationPort: '443',
    host: `service-${index}.example.com`,
    processPath: '/Applications/Browser.app/Contents/MacOS/Browser',
  },
  upload: index * 1024,
  download: index * 4096,
  start: new Date(Date.now() - index * 60_000).toISOString(),
  chains: ['🇭🇰 香港 01 | IPLC 1x', '🚀 节点选择'],
  rule: 'GeoSite',
  rulePayload: 'netflix',
}))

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
          updatedAt: new Date(Date.now() - 3_600_000).toISOString(),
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
          updatedAt: new Date(Date.now() - 7_200_000).toISOString(),
        },
      },
    })
  }
  if (pathname === '/rules') return sendJson(response, { rules: RULES })
  if (pathname === '/connections' && request.method === 'GET') {
    return sendJson(response, {
      downloadTotal: 18_874_368,
      uploadTotal: 4_294_967,
      connections,
      memory: 12_582_912,
    })
  }
  if (pathname.startsWith('/connections') && request.method === 'DELETE') {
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
    } else if (pathname === '/logs') {
      sendWebSocketJson(socket, {
        type: 'info',
        payload: `[TCP] 127.0.0.1:${51000 + tick} --> service-${tick % 42}.example.com:443 match GeoSite(netflix) using 🚀 节点选择[🇭🇰 香港 01 | IPLC 1x]`,
      })
    }
  }, 1000)

  socket.on('close', () => clearInterval(timer))
  socket.on('error', () => clearInterval(timer))
})

server.listen(PORT, () => {
  console.log(`mock mihomo listening on http://127.0.0.1:${PORT}`)
})
