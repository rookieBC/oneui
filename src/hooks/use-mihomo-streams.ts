import { useCallback, useEffect, useRef, useState } from 'react'

import { useMihomoClient } from '@/hooks/use-mihomo'
import { useStream } from '@/hooks/use-stream'
import {
  connectionTotals,
  demoConnectionsSnapshot,
  tickDemoConnections,
} from '@/lib/demo/connections'
import { randomLog, seedLogs } from '@/lib/demo/logs'
import type { StreamStatus } from '@/lib/mihomo/stream'
import type {
  ConnectionsSnapshot,
  LogEntry,
  LogLevel,
  MemorySample,
  TrafficSample,
} from '@/lib/mihomo/types'

/** Number of seconds shown in the traffic chart. */
export const TRAFFIC_WINDOW = 150

interface TrafficState {
  sample: TrafficSample
  history: TrafficSample[]
}

const EMPTY_TRAFFIC: TrafficState = { sample: { up: 0, down: 0 }, history: [] }

/** Deterministic-looking history so demo mode opens with a full chart. */
function seedTrafficHistory(): TrafficState {
  const history: TrafficSample[] = []
  for (let tick = 1; tick <= TRAFFIC_WINDOW; tick += 1) {
    history.push({
      down: 240_000 + Math.round(Math.sin(tick / 3) * 120_000) + Math.round(Math.random() * 40_000),
      up: 40_000 + Math.round(Math.cos(tick / 4) * 25_000) + Math.round(Math.random() * 8_000),
    })
  }
  return { sample: history[history.length - 1] ?? { up: 0, down: 0 }, history }
}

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
  const [states, setStates] = useState<Map<string, TrafficState>>(() =>
    client.kind === 'demo' ? new Map([[client.baseUrl, seedTrafficHistory()]]) : new Map(),
  )
  const [streamStatus, setStreamStatus] = useState<StreamStatus>('closed')
  const simulated = client.kind === 'demo'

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

  useStream<TrafficSample>(
    enabled && !simulated ? client.trafficUrl() : null,
    handleMessage,
    setStreamStatus,
  )

  // Demo mode has no WebSocket: generate a believable 1s stream locally.
  useEffect(() => {
    if (!simulated || !enabled) return
    let tick = 0
    const nextSample = (): TrafficSample => {
      tick += 1
      return {
        down:
          240_000 + Math.round(Math.sin(tick / 3) * 120_000) + Math.round(Math.random() * 40_000),
        up: 40_000 + Math.round(Math.cos(tick / 4) * 25_000) + Math.round(Math.random() * 8_000),
      }
    }
    const timer = setInterval(() => handleMessage(nextSample()), 1000)
    return () => clearInterval(timer)
  }, [simulated, enabled, handleMessage])

  const current = states.get(client.baseUrl) ?? EMPTY_TRAFFIC
  return { ...current, status: simulated ? (enabled ? 'open' : 'closed') : streamStatus }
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
  const [streamStatus, setStreamStatus] = useState<StreamStatus>('closed')
  const simulated = client.kind === 'demo'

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

  useStream<MemorySample>(
    enabled && !simulated ? client.memoryUrl() : null,
    handleMessage,
    setStreamStatus,
  )

  useEffect(() => {
    if (!simulated || !enabled) return
    let tick = 0
    const emit = () => {
      tick += 1
      handleMessage({
        inuse: 12_582_912 + tick * 2048 + Math.round(Math.sin(tick / 5) * 524_288),
        oslimit: 0,
      })
    }
    emit()
    const timer = setInterval(emit, 1000)
    return () => clearInterval(timer)
  }, [simulated, enabled, handleMessage])

  return {
    sample: states.get(client.baseUrl) ?? EMPTY_MEMORY,
    status: simulated ? (enabled ? 'open' : 'closed') : streamStatus,
  }
}

const EMPTY_CONNECTIONS: ConnectionsSnapshot = {
  connections: [],
  downloadTotal: 0,
  uploadTotal: 0,
}

export interface ConnectionsStream {
  snapshot: ConnectionsSnapshot
  status: StreamStatus
}

/**
 * Live connection table. mihomo pushes a full snapshot on every open/close,
 * so the list is replaced rather than merged; callers should treat it as immutable.
 */
export function useConnectionsStream(enabled: boolean): ConnectionsStream {
  const client = useMihomoClient()
  const simulated = client.kind === 'demo'
  const [states, setStates] = useState<Map<string, ConnectionsSnapshot>>(() =>
    simulated ? new Map([[client.baseUrl, demoConnectionsSnapshot()]]) : new Map(),
  )
  const [streamStatus, setStreamStatus] = useState<StreamStatus>('closed')

  const handleMessage = useCallback(
    (next: ConnectionsSnapshot) => {
      setStates((previous) => {
        const updated = new Map(previous)
        updated.set(client.baseUrl, next)
        return updated
      })
    },
    [client.baseUrl],
  )

  useStream<ConnectionsSnapshot>(
    enabled && !simulated ? client.connectionsUrl() : null,
    handleMessage,
    setStreamStatus,
  )

  // Demo mode has no WebSocket: churn the table locally once a second.
  useEffect(() => {
    if (!simulated || !enabled) return
    const timer = setInterval(() => {
      const connections = tickDemoConnections()
      setStates((previous) => {
        const updated = new Map(previous)
        updated.set(client.baseUrl, {
          connections,
          ...connectionTotals(connections),
        })
        return updated
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [simulated, enabled, client.baseUrl])

  return {
    snapshot: states.get(client.baseUrl) ?? EMPTY_CONNECTIONS,
    status: simulated ? (enabled ? 'open' : 'closed') : streamStatus,
  }
}

/** Log lines kept in memory; older ones are dropped so a busy kernel can't grow unbounded. */
export const LOG_BUFFER = 500

export interface TaggedLogEntry {
  id: number
  level: LogLevel
  at: number
  payload: string
}

export interface LogStream {
  entries: TaggedLogEntry[]
  status: StreamStatus
  paused: boolean
  setPaused: (paused: boolean) => void
  clear: () => void
}

/**
 * Live kernel log. Kept in a ref-backed ring buffer so a paused view keeps
 * rendering a stable snapshot while the stream continues underneath.
 */
export function useLogStream(enabled: boolean): LogStream {
  const client = useMihomoClient()
  const simulated = client.kind === 'demo'
  const [entries, setEntries] = useState<TaggedLogEntry[]>(() =>
    simulated ? seedLogs().map((entry) => tag(entry, Math.random())) : [],
  )
  const [streamStatus, setStreamStatus] = useState<StreamStatus>('closed')
  const [paused, setPaused] = useState(false)
  const nextId = useRef(entries.length)

  const push = useCallback((entry: LogEntry) => {
    nextId.current += 1
    const tagged = tag(entry, nextId.current)
    setEntries((previous) => {
      const next =
        previous.length >= LOG_BUFFER ? previous.slice(previous.length - LOG_BUFFER + 1) : previous
      return [...next, tagged]
    })
  }, [])

  useStream<LogEntry>(enabled && !simulated ? client.logsUrl('debug') : null, push, setStreamStatus)

  useEffect(() => {
    if (!simulated || !enabled || paused) return
    const timer = setInterval(() => push(randomLog()), 900)
    return () => clearInterval(timer)
  }, [simulated, enabled, paused, push])

  return {
    entries,
    status: simulated ? (enabled ? 'open' : 'closed') : streamStatus,
    paused,
    setPaused,
    clear: useCallback(() => setEntries([]), []),
  }
}

function tag(entry: LogEntry, id: number): TaggedLogEntry {
  return {
    id,
    level: entry.type,
    at: entry.time ? new Date(entry.time).getTime() : Date.now(),
    payload: entry.payload,
  }
}
