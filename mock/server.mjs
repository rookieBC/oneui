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

const PORT = Number(process.env.MOCK_PORT ?? 9090)
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'

const NODES = [
  ['🇭🇰 香港 01 | IPLC 1x', 'Shadowsocks', 92],
  ['🇭🇰 香港 02 | IPLC 1x', 'Shadowsocks', 128],
  ['🇭🇰 香港 03 | BGP', 'Trojan', 156],
  ['🇭🇰 香港 04 | CN2', 'Hysteria2', 187],
  ['🇹🇼 台北 01 | Hinet', 'Trojan', 214],
  ['🇯🇵 东京 01 | IEPL 1.5x', 'VMess', 268],
  ['🇯🇵 东京 02 | IEPL 1.5x', 'VMess', 312],
  ['🇯🇵 大阪 01 | BGP', 'Shadowsocks', 355],
  ['🇸🇬 新加坡 01 | IPLC', 'Trojan', 402],
  ['🇸🇬 新加坡 02 | BGP', 'Shadowsocks', 466],
  ['🇺🇸 洛杉矶 01 | CN2 GIA', 'VMess', 512],
  ['🇺🇸 洛杉矶 02 | CN2 GIA', 'VMess', 588],
  ['🇺🇸 圣何塞 01 | BGP', 'Trojan', 640],
  ['🇰🇷 首尔 01 | KT', 'Shadowsocks', 720],
  ['🇬🇧 伦敦 01 | BGP', 'Hysteria2', 0],
  ['🇩🇪 法兰克福 01 | BGP', 'Hysteria2', 0],
  ['🇦🇺 悉尼 01 | BGP', 'Shadowsocks', 180],
  ['🇨🇳 回国专线', 'Shadowsocks', 240],
]

const nodeNames = NODES.map(([name]) => name)

const PROXIES = Object.fromEntries(
  NODES.map(([name, type, delay]) => [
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

const GROUPS = [
  {
    name: '🚀 节点选择',
    type: 'Selector',
    now: '🇭🇰 香港 01 | IPLC 1x',
    all: [...nodeNames, 'DIRECT'],
  },
  {
    name: '♻️ 自动选择',
    type: 'URLTest',
    now: '🇭🇰 香港 01 | IPLC 1x',
    all: nodeNames.filter((name) => !name.includes('回国专线')),
  },
  {
    name: '🌍 国外媒体',
    type: 'Selector',
    now: '🇯🇵 东京 01 | IEPL 1.5x',
    all: [
      '🚀 节点选择',
      '♻️ 自动选择',
      '🇭🇰 香港 02 | IPLC 1x',
      '🇸🇬 新加坡 01 | IPLC',
      '🇺🇸 洛杉矶 01 | CN2 GIA',
    ],
  },
  {
    name: '📲 电报消息',
    type: 'Selector',
    now: '🇸🇬 新加坡 02 | BGP',
    all: ['🚀 节点选择', '🇭🇰 香港 03 | BGP', '🇸🇬 新加坡 02 | BGP', '🇯🇵 东京 02 | IEPL 1.5x'],
  },
  {
    name: '🍎 苹果服务',
    type: 'Selector',
    now: '🇭🇰 香港 04 | CN2',
    all: ['DIRECT', '🚀 节点选择', '🇭🇰 香港 04 | CN2', '🇹🇼 台北 01 | Hinet'],
  },
  {
    name: '🎯 全球直连',
    type: 'Selector',
    now: 'DIRECT',
    all: ['DIRECT', '🇨🇳 回国专线'],
  },
  {
    name: '🛑 广告拦截',
    type: 'Selector',
    now: 'REJECT',
    all: ['REJECT', 'DIRECT', '🚀 节点选择'],
  },
  {
    name: '🐟 漏网之鱼',
    type: 'Selector',
    now: '🚀 节点选择',
    all: ['🚀 节点选择', '♻️ 自动选择', 'DIRECT'],
  },
]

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

const configs = {
  mode: 'rule',
  'mixed-port': 7890,
  'allow-lan': false,
  'log-level': 'info',
  ipv6: false,
  'external-controller': '0.0.0.0:9090',
}

const RULES = [
  { type: 'DomainSuffix', payload: 'openai.com', proxy: '🚀 节点选择', size: -1 },
  { type: 'DomainSuffix', payload: 'telegram.org', proxy: '📲 电报消息', size: -1 },
  { type: 'GeoSite', payload: 'netflix', proxy: '🌍 国外媒体', size: -1 },
  { type: 'GeoSite', payload: 'apple', proxy: '🍎 苹果服务', size: -1 },
  { type: 'GeoSite', payload: 'category-ads-all', proxy: '🛑 广告拦截', size: -1 },
  { type: 'GeoIP', payload: 'CN', proxy: '🎯 全球直连', size: -1 },
  { type: 'Match', payload: '', proxy: '🐟 漏网之鱼', size: -1 },
]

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
  if (pathname === '/configs') return sendJson(response, null, 204)
  if (pathname === '/proxies') return sendJson(response, { proxies: PROXIES })
  if (pathname === '/providers/proxies') {
    return sendJson(response, {
      providers: {
        机场订阅: {
          name: '机场订阅',
          type: 'Proxy',
          vehicleType: 'HTTP',
          proxies: NODES.map(([name]) => PROXIES[name]),
          updatedAt: new Date(Date.now() - 3_600_000).toISOString(),
          subscriptionInfo: {
            Upload: 1_284_000_000,
            Download: 8_642_000_000,
            Total: 100_000_000_000,
            Expire: Math.floor((Date.now() + 86_400_000 * 23) / 1000),
          },
        },
      },
    })
  }
  if (pathname === '/providers/rules') {
    return sendJson(response, {
      providers: {
        geosite: {
          name: 'geosite',
          type: 'Rule',
          vehicleType: 'HTTP',
          behavior: 'domain',
          ruleCount: 218_704,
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
      const base = NODES.find(([nodeName]) => nodeName === member)?.[2] ?? 300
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
