import type {
  ConfigSummary,
  Connection,
  ConnectionsSnapshot,
  LogLevel,
  Proxy,
  ProxyProvider,
  ReloadConfigOptions,
  Rule,
  RuleProvider,
  VersionInfo,
} from './types'

export class MihomoApiError extends Error {
  readonly status: number
  readonly body: string | undefined

  constructor(status: number, message: string, body?: string) {
    super(message)
    this.name = 'MihomoApiError'
    this.status = status
    this.body = body
  }
}

export interface MihomoClientOptions {
  /** Controller address. An empty string means "same origin". */
  endpoint: string
  secret?: string
  fetchImpl?: typeof fetch
}

export interface RequestOptions {
  signal?: AbortSignal
}

/**
 * Turn whatever the user typed into a usable base URL.
 * Supports `127.0.0.1:9090`, `http://host:9090/`, and arbitrary path prefixes.
 */
export function normalizeEndpoint(raw: string): string {
  const value = raw.trim()
  if (!value) return ''

  if (value.startsWith('/')) {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    return `${origin}${value}`.replace(/\/+$/, '')
  }

  const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(value)
    ? value
    : /^(localhost|127\.0\.0\.1|\[::1\])/i.test(value)
      ? `http://${value}`
      : /^[\w.-]+(:\d+)?(\/|$)/.test(value)
        ? `http://${value}`
        : value

  return withScheme.replace(/\/+$/, '')
}

/** Resolve the effective base URL, falling back to the page origin. */
export function resolveBaseUrl(endpoint: string): string {
  if (endpoint.trim()) return normalizeEndpoint(endpoint)
  if (typeof window !== 'undefined') return window.location.origin
  return ''
}

/** Human readable controller address, e.g. `127.0.0.1:9090`. */
export function endpointLabel(endpoint: string): string {
  if (!endpoint.trim()) return '当前站点'
  return normalizeEndpoint(endpoint).replace(/^[a-z][a-z\d+.-]*:\/\//i, '')
}

function toSocketUrl(baseUrl: string): string {
  return baseUrl.replace(/^http/i, 'ws')
}

function messageForStatus(status: number, body: string | undefined): string {
  if (status === 401) return '密钥无效或缺失（HTTP 401）'
  if (status === 403) return '访问被拒绝（HTTP 403）'
  if (status === 404) return '接口不存在，请确认 mihomo 版本（HTTP 404）'
  if (status >= 500) return `内核返回错误（HTTP ${status}）`
  return body?.trim() || `请求失败（HTTP ${status}）`
}

/**
 * Thin, typed wrapper around the mihomo RESTful API.
 *
 * The client is intentionally stateless: construct one per endpoint/secret pair
 * and share it through React Query instead of storing it in global state.
 */
export class MihomoClient {
  /** `demo` identifies the in-memory fixture client used for design reviews. */
  readonly kind: 'http' | 'demo' = 'http'
  readonly baseUrl: string
  private readonly secret: string
  private readonly fetchImpl: typeof fetch

  constructor(options: MihomoClientOptions) {
    this.baseUrl = resolveBaseUrl(options.endpoint)
    this.secret = options.secret?.trim() ?? ''
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis)
  }

  /** WebSocket URL for a streaming endpoint, with the secret as a query token. */
  socketUrl(path: string, params?: Record<string, string>): string {
    const url = new URL(`${toSocketUrl(this.baseUrl)}${path}`)
    if (this.secret) url.searchParams.set('token', this.secret)
    for (const [key, value] of Object.entries(params ?? {})) {
      url.searchParams.set(key, value)
    }
    return url.toString()
  }

  private async request<T>(
    path: string,
    init: RequestInit = {},
    options: RequestOptions = {},
  ): Promise<T> {
    const headers = new Headers(init.headers)
    if (this.secret) headers.set('Authorization', `Bearer ${this.secret}`)
    if (init.body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }

    let response: Response
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        ...init,
        headers,
        signal: options.signal,
        cache: 'no-store',
      })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error
      throw new MihomoApiError(
        0,
        '无法连接到内核，请检查地址、端口以及 CORS 设置',
        error instanceof Error ? error.message : String(error),
      )
    }

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      throw new MihomoApiError(response.status, messageForStatus(response.status, body), body)
    }

    // A static host answers unknown paths with the SPA shell; that means there
    // is no mihomo API behind this origin.
    const contentType = response.headers.get('content-type') ?? ''
    if (contentType.includes('text/html')) {
      throw new MihomoApiError(0, '当前地址返回的是网页而不是 mihomo API')
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
      return undefined as T
    }

    const text = await response.text()
    if (!text) return undefined as T

    try {
      return JSON.parse(text) as T
    } catch {
      throw new MihomoApiError(response.status, '内核返回了无法解析的数据', text)
    }
  }

  // ---------------------------------------------------------------- core ----

  version(options?: RequestOptions): Promise<VersionInfo> {
    return this.request<VersionInfo>('/version', {}, options)
  }

  configs(options?: RequestOptions): Promise<ConfigSummary> {
    return this.request<ConfigSummary>('/configs', {}, options)
  }

  patchConfigs(patch: Partial<ConfigSummary>, options?: RequestOptions): Promise<void> {
    return this.request<void>('/configs', { method: 'PATCH', body: JSON.stringify(patch) }, options)
  }

  reloadConfig(config: ReloadConfigOptions, options?: RequestOptions): Promise<void> {
    const query = config.force === false ? '' : '?force=true'
    return this.request<void>(
      `/configs${query}`,
      { method: 'PUT', body: JSON.stringify(config) },
      options,
    )
  }

  restart(options?: RequestOptions): Promise<void> {
    return this.request<void>('/restart', { method: 'POST' }, options)
  }

  upgradeGeo(options?: RequestOptions): Promise<void> {
    return this.request<void>('/upgrade/geo', { method: 'POST' }, options)
  }

  // ------------------------------------------------------------- proxies ----

  async proxies(options?: RequestOptions): Promise<Record<string, Proxy>> {
    const data = await this.request<{ proxies: Record<string, Proxy> }>('/proxies', {}, options)
    return data.proxies
  }

  selectProxy(group: string, name: string, options?: RequestOptions): Promise<void> {
    return this.request<void>(
      `/proxies/${encodeURIComponent(group)}`,
      { method: 'PUT', body: JSON.stringify({ name }) },
      options,
    )
  }

  proxyDelay(
    name: string,
    params: { url?: string; timeout?: number; signal?: AbortSignal } = {},
  ): Promise<{ delay: number }> {
    const search = new URLSearchParams()
    if (params.url) search.set('url', params.url)
    if (params.timeout) search.set('timeout', String(params.timeout))
    const query = search.size ? `?${search.toString()}` : ''
    return this.request<{ delay: number }>(
      `/proxies/${encodeURIComponent(name)}/delay${query}`,
      {},
      { signal: params.signal },
    )
  }

  groupDelay(
    name: string,
    params: { url?: string; timeout?: number; signal?: AbortSignal } = {},
  ): Promise<Record<string, number>> {
    const search = new URLSearchParams()
    if (params.url) search.set('url', params.url)
    if (params.timeout) search.set('timeout', String(params.timeout))
    const query = search.size ? `?${search.toString()}` : ''
    return this.request<Record<string, number>>(
      `/group/${encodeURIComponent(name)}/delay${query}`,
      {},
      { signal: params.signal },
    )
  }

  proxyProviders(options?: RequestOptions): Promise<Record<string, ProxyProvider>> {
    return this.request<{ providers: Record<string, ProxyProvider> }>(
      '/providers/proxies',
      {},
      options,
    ).then((data) => data.providers)
  }

  updateProxyProvider(name: string, options?: RequestOptions): Promise<void> {
    return this.request<void>(
      `/providers/proxies/${encodeURIComponent(name)}`,
      { method: 'PUT' },
      options,
    )
  }

  healthCheckProxyProvider(name: string, options?: RequestOptions): Promise<void> {
    return this.request<void>(
      `/providers/proxies/${encodeURIComponent(name)}/healthcheck`,
      {},
      options,
    )
  }

  // --------------------------------------------------------------- rules ----

  rules(options?: RequestOptions): Promise<Rule[]> {
    return this.request<{ rules: Rule[] }>('/rules', {}, options).then((data) => data.rules)
  }

  ruleProviders(options?: RequestOptions): Promise<Record<string, RuleProvider>> {
    return this.request<{ providers: Record<string, RuleProvider> }>(
      '/providers/rules',
      {},
      options,
    ).then((data) => data.providers)
  }

  updateRuleProvider(name: string, options?: RequestOptions): Promise<void> {
    return this.request<void>(
      `/providers/rules/${encodeURIComponent(name)}`,
      { method: 'PUT' },
      options,
    )
  }

  // --------------------------------------------------------- connections ----

  connections(options?: RequestOptions): Promise<ConnectionsSnapshot> {
    return this.request<ConnectionsSnapshot>('/connections', {}, options)
  }

  closeConnection(id: string, options?: RequestOptions): Promise<void> {
    return this.request<void>(
      `/connections/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      options,
    )
  }

  closeAllConnections(options?: RequestOptions): Promise<void> {
    return this.request<void>('/connections', { method: 'DELETE' }, options)
  }

  // -------------------------------------------------------------- stream ----

  trafficUrl(): string {
    return this.socketUrl('/traffic')
  }

  memoryUrl(): string {
    return this.socketUrl('/memory')
  }

  logsUrl(level: LogLevel = 'info'): string {
    return this.socketUrl('/logs', { level })
  }

  connectionsUrl(): string {
    return this.socketUrl('/connections')
  }
}

/** Narrow a Proxy into a selectable group. */
export function isProxyGroup(proxy: Proxy): proxy is Proxy & { all: string[] } {
  return Array.isArray(proxy.all) && proxy.all.length > 0
}

/** Turn an unknown error into something safe to show in the UI. */
export function describeError(error: unknown): string {
  if (error instanceof MihomoApiError) return error.message
  if (error instanceof Error) return error.message
  return '未知错误'
}

export type { Connection, ConnectionsSnapshot }
