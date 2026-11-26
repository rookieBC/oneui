/**
 * Type definitions for the mihomo (Clash Meta) RESTful API.
 * Reference: https://wiki.metacubex.one/api/
 */

export type ProxyMode = 'rule' | 'global' | 'direct'
export type LogLevel = 'debug' | 'info' | 'warning' | 'error'
export type RuleType =
  | 'Domain'
  | 'DomainSuffix'
  | 'DomainKeyword'
  | 'DomainRegex'
  | 'GeoSite'
  | 'GeoIP'
  | 'IPCIDR'
  | 'SrcIPCIDR'
  | 'IPASN'
  | 'Process'
  | 'ProcessPath'
  | 'ProcessPathRegex'
  | 'Match'
  | 'RuleSet'
  | 'Script'
  | 'SubRules'
  | (string & {})

export interface VersionInfo {
  version: string
  meta?: boolean
  premium?: boolean
  /** Present on some builds. */
  built?: string
  /** Present on some builds. */
  commit?: string
}

export interface TrafficSample {
  up: number
  down: number
}

export interface MemorySample {
  inuse: number
  oslimit?: number
}

export interface LogEntry {
  type: LogLevel
  payload: string
  /** Filled client-side so the UI can key rows. */
  time?: string
}

export interface DelayHistory {
  time: string
  delay: number
}

export interface Proxy {
  name: string
  type: string
  udp?: boolean
  xudp?: boolean
  tfo?: boolean
  alive?: boolean
  now?: string
  all?: string[]
  history?: DelayHistory[]
  /** Present on provider-backed nodes. */
  provider?: string
  testUrl?: string
  expectedStatus?: string
}

export interface ProxyProvider {
  name: string
  type: string
  vehicleType?: string
  proxies: Proxy[]
  updatedAt: string
  subscriptionInfo?: {
    Upload?: number
    Download?: number
    Total?: number
    Expire?: number
  }
}

export interface Rule {
  type: RuleType
  payload: string
  proxy: string
  size?: number
}

export interface RuleProvider {
  name: string
  type: string
  vehicleType?: string
  behavior?: string
  ruleCount?: number
  updatedAt: string
}

export interface ConnectionMetadata {
  network?: string
  type?: string
  sourceIP?: string
  destinationIP?: string
  sourcePort?: string
  destinationPort?: string
  sourceGeoIP?: string | null
  destinationGeoIP?: string | null
  host?: string
  dnsMode?: string
  processPath?: string
  specialProxy?: string
  specialRules?: string
  remoteDestination?: string
  sniffHost?: string
  inboundName?: string
  inboundUser?: string
  inboundPort?: string
  uid?: number
}

export interface Connection {
  id: string
  metadata: ConnectionMetadata
  upload: number
  download: number
  start: string
  chains: string[]
  rule: string
  rulePayload: string
}

export interface ConnectionsSnapshot {
  downloadTotal: number
  uploadTotal: number
  connections: Connection[]
  memory?: number
}

export interface TunConfig {
  enable?: boolean
  stack?: string
  device?: string
  'auto-route'?: boolean
  'auto-detect-interface'?: boolean
}

export interface ConfigSummary {
  port?: number
  'socks-port'?: number
  'redir-port'?: number
  'tproxy-port'?: number
  'mixed-port'?: number
  'allow-lan'?: boolean
  'bind-address'?: string
  mode?: ProxyMode
  'log-level'?: LogLevel
  ipv6?: boolean
  tun?: TunConfig
  'external-controller'?: string
  'external-ui'?: string
  secret?: string
  'interface-name'?: string
  'routing-mark'?: number
  'unified-delay'?: boolean
  'tcp-concurrent'?: boolean
  'find-process-mode'?: string
  'global-client-fingerprint'?: string
  /** `user:pass` pairs required for LAN clients; empty means open. */
  authentication?: string[]
}

export interface ReloadConfigOptions {
  /** Path to a config file on the mihomo host. */
  path?: string
  /** Inline config payload (parsed YAML object or raw string). */
  payload?: string
  force?: boolean
}
