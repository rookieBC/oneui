import { type ReactNode, useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/cn'

interface VirtualListProps<T> {
  items: T[]
  /** Fixed row height in pixels — the windowing math depends on it. */
  rowHeight: number
  renderRow: (item: T, index: number) => ReactNode
  getKey: (item: T, index: number) => string
  className?: string
  overscan?: number
}

/**
 * Minimal fixed-height windowing list. Connection tables can hold thousands of
 * rows and re-render every second, so only the visible slice is mounted.
 */
export function VirtualList<T>({
  items,
  rowHeight,
  renderRow,
  getKey,
  className,
  overscan = 8,
}: VirtualListProps<T>) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [viewportHeight, setViewportHeight] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    setViewportHeight(element.clientHeight)
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) setViewportHeight(entry.contentRect.height)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const total = items.length
  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan)
  const visibleCount = Math.ceil(viewportHeight / rowHeight) + overscan * 2
  const last = Math.min(total, first + visibleCount)
  const slice = items.slice(first, last)

  return (
    <div
      ref={ref}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      className={cn('overflow-y-auto overscroll-contain', className)}
    >
      <div className="relative" style={{ height: total * rowHeight }}>
        <div style={{ transform: `translateY(${first * rowHeight}px)` }}>
          {slice.map((item, index) => (
            <div key={getKey(item, first + index)} style={{ height: rowHeight }}>
              {renderRow(item, first + index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
