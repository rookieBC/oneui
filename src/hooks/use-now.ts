import { useEffect, useState } from 'react'

/** A clock that re-renders on an interval — for「3 分钟前」and「已持续 2 分」labels. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])

  return now
}
