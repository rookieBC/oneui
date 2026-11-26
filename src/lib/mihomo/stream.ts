export type StreamStatus = 'connecting' | 'open' | 'closed'

export interface StreamOptions<T> {
  url: string
  onMessage: (message: T) => void
  onStatus?: (status: StreamStatus) => void
  /** Minimum delay between reconnection attempts, in milliseconds. */
  minRetryDelay?: number
  /** Maximum delay between reconnection attempts, in milliseconds. */
  maxRetryDelay?: number
  /** Disconnect while the tab is hidden and reconnect when it becomes visible. */
  pauseWhenHidden?: boolean
  parse?: (raw: string) => T | null
}

function defaultParse<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

/**
 * Open a WebSocket stream with automatic reconnection.
 *
 * Returns a dispose function. The mihomo streaming endpoints (`/traffic`,
 * `/memory`, `/logs`, `/connections`) all emit JSON, so parsing can be shared.
 */
export function openStream<T>(options: StreamOptions<T>): () => void {
  const {
    url,
    onMessage,
    onStatus,
    minRetryDelay = 500,
    maxRetryDelay = 10_000,
    pauseWhenHidden = true,
    parse = defaultParse<T>,
  } = options

  let disposed = false
  let socket: WebSocket | null = null
  let attempt = 0
  let retryTimer: ReturnType<typeof setTimeout> | undefined

  const isHidden = () =>
    pauseWhenHidden && typeof document !== 'undefined' && document.visibilityState === 'hidden'

  const scheduleReconnect = () => {
    if (disposed || isHidden()) return
    const backoff = Math.min(maxRetryDelay, minRetryDelay * 2 ** attempt)
    const jitter = backoff * 0.2 * Math.random()
    attempt += 1
    retryTimer = setTimeout(connect, backoff + jitter)
  }

  const connect = () => {
    if (disposed || isHidden()) return

    onStatus?.('connecting')

    let next: WebSocket
    try {
      next = new WebSocket(url)
    } catch {
      scheduleReconnect()
      return
    }
    socket = next

    next.onopen = () => {
      attempt = 0
      onStatus?.('open')
    }

    next.onmessage = (event) => {
      if (typeof event.data !== 'string') return
      const message = parse(event.data)
      if (message !== null) onMessage(message)
    }

    next.onerror = () => {
      // `onclose` always follows; closing here makes the failure immediate.
      next.close()
    }

    next.onclose = () => {
      if (socket === next) socket = null
      if (disposed) return
      onStatus?.('closed')
      scheduleReconnect()
    }
  }

  const handleVisibilityChange = () => {
    if (disposed) return
    if (isHidden()) {
      clearTimeout(retryTimer)
      socket?.close()
      socket = null
      onStatus?.('closed')
    } else if (!socket) {
      attempt = 0
      connect()
    }
  }

  connect()
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange)
  }

  return () => {
    disposed = true
    clearTimeout(retryTimer)
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
    socket?.close()
    socket = null
  }
}
