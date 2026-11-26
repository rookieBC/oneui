import { useCallback, useState } from 'react'

import { useMihomoClient } from '@/hooks/use-mihomo'
import { useStream } from '@/hooks/use-stream'
import type { StreamStatus } from '@/lib/mihomo/stream'
import type { MemorySample, TrafficSample } from '@/lib/mihomo/types'

/** Number of seconds shown in the traffic chart. */
export const TRAFFIC_WINDOW = 150

interface TrafficState {
  sample: TrafficSample
  history: TrafficSample[]
}

const EMPTY_TRAFFIC: TrafficState = { sample: { up: 0, down: 0 }, history: [] }

export interface TrafficStream {
  sample: TrafficSample
  history: TrafficSample[]
  status: StreamStatus
}

/**
 * Live upload/download rates plus a rolling window for charts.
 * Samples are keyed by base URL so switching controllers never mixes data.
 */
export function useTrafficStream(enabled: boolean): TrafficStream {
  const client = useMihomoClient()
  const [states, setStates] = useState<Map<string, TrafficState>>(() => new Map())
  const [status, setStatus] = useState<StreamStatus>('closed')

  const handleMessage = useCallback(
    (next: TrafficSample) => {
      setStates((previous) => {
        const base = previous.get(client.baseUrl) ?? EMPTY_TRAFFIC
        const start = Math.max(0, base.history.length - TRAFFIC_WINDOW + 1)
        const updated = new Map(previous)
        updated.set(client.baseUrl, {
          sample: next,
          history: [...base.history.slice(start), next],
        })
        return updated
      })
    },
    [client.baseUrl],
  )

  useStream<TrafficSample>(enabled ? client.trafficUrl() : null, handleMessage, setStatus)

  const current = states.get(client.baseUrl) ?? EMPTY_TRAFFIC
  return { ...current, status }
}

const EMPTY_MEMORY: MemorySample = { inuse: 0 }

export interface MemoryStream {
  sample: MemorySample
  status: StreamStatus
}

/** Live memory usage of the core. */
export function useMemoryStream(enabled: boolean): MemoryStream {
  const client = useMihomoClient()
  const [states, setStates] = useState<Map<string, MemorySample>>(() => new Map())
  const [status, setStatus] = useState<StreamStatus>('closed')

  const handleMessage = useCallback(
    (next: MemorySample) => {
      setStates((previous) => {
        const updated = new Map(previous)
        updated.set(client.baseUrl, next)
        return updated
      })
    },
    [client.baseUrl],
  )

  useStream<MemorySample>(enabled ? client.memoryUrl() : null, handleMessage, setStatus)

  return { sample: states.get(client.baseUrl) ?? EMPTY_MEMORY, status }
}
