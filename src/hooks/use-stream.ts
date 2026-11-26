import { useEffect, useRef } from 'react'

import { openStream, type StreamStatus } from '@/lib/mihomo/stream'

/**
 * Subscribe to a mihomo WebSocket endpoint for as long as `url` is non-null.
 * The latest callback is always used without re-opening the socket.
 */
export function useStream<T>(
  url: string | null,
  onMessage: (message: T) => void,
  onStatus?: (status: StreamStatus) => void,
): void {
  const messageRef = useRef(onMessage)
  const statusRef = useRef(onStatus)

  useEffect(() => {
    messageRef.current = onMessage
    statusRef.current = onStatus
  })

  useEffect(() => {
    if (!url) return
    return openStream<T>({
      url,
      onMessage: (message) => messageRef.current(message),
      onStatus: (status) => statusRef.current?.(status),
    })
  }, [url])
}
