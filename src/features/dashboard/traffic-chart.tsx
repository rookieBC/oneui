import { useEffect, useRef, useState } from 'react'

import { useIsDark } from '@/hooks/use-is-dark'
import { formatSpeed } from '@/lib/format'
import type { TrafficSample } from '@/lib/mihomo/types'

/** Must match the rolling window in `useTrafficStream`. */
const WINDOW_SECONDS = 150
const PADDING = { top: 12, right: 76, bottom: 24, left: 0 }

function niceMax(value: number): number {
  const safe = Math.max(value, 16 * 1024)
  const magnitude = 1024 ** Math.floor(Math.log(safe) / Math.log(1024))
  const normalized = safe / magnitude
  const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000]
  return (steps.find((step) => normalized <= step) ?? 1000) * magnitude
}

interface ChartColors {
  down: string
  up: string
  grid: string
  label: string
}

function colorsFor(dark: boolean): ChartColors {
  return dark
    ? {
        down: '#9aa8ea',
        up: '#72c7a2',
        grid: 'rgba(148, 163, 184, 0.1)',
        label: 'rgba(155, 158, 166, 0.85)',
      }
    : {
        down: '#5f6fc0',
        up: '#479a7d',
        grid: 'rgba(100, 116, 139, 0.12)',
        label: 'rgba(110, 114, 121, 0.9)',
      }
}

interface Point {
  x: number
  y: number
}

function traceLine(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.beginPath()
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y)
    else ctx.lineTo(point.x, point.y)
  })
  ctx.stroke()
}

function fillArea(ctx: CanvasRenderingContext2D, points: Point[], baseline: number, color: string) {
  const first = points[0]
  const last = points[points.length - 1]
  if (!first || !last) return

  const gradient = ctx.createLinearGradient(0, PADDING.top, 0, baseline)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, 'transparent')

  ctx.beginPath()
  ctx.moveTo(first.x, baseline)
  for (const point of points) ctx.lineTo(point.x, point.y)
  ctx.lineTo(last.x, baseline)
  ctx.closePath()
  ctx.fillStyle = gradient
  ctx.fill()
}

function drawChart(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  samples: TrafficSample[],
  dark: boolean,
) {
  const colors = colorsFor(dark)
  const plotWidth = Math.max(0, width - PADDING.left - PADDING.right)
  const plotHeight = Math.max(0, height - PADDING.top - PADDING.bottom)
  const baseline = PADDING.top + plotHeight

  const dataMax = samples.reduce((max, sample) => Math.max(max, sample.down, sample.up), 0)
  const maxValue = niceMax(dataMax)

  ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'right'
  ctx.lineWidth = 1

  for (let index = 0; index <= 4; index += 1) {
    const y = PADDING.top + (plotHeight * index) / 4
    ctx.strokeStyle = colors.grid
    ctx.beginPath()
    ctx.moveTo(PADDING.left, y)
    ctx.lineTo(PADDING.left + plotWidth, y)
    ctx.stroke()

    ctx.fillStyle = colors.label
    ctx.fillText(formatSpeed(maxValue * (1 - index / 4)), width - 4, y)
  }

  ctx.textAlign = 'left'
  ctx.fillStyle = colors.label
  ctx.fillText('2.5 分钟前', PADDING.left, height - 10)
  ctx.textAlign = 'right'
  ctx.fillText('现在', width - PADDING.right, height - 10)

  if (samples.length === 0) {
    ctx.textAlign = 'center'
    ctx.fillStyle = colors.label
    ctx.font = '13px ui-sans-serif, system-ui, sans-serif'
    ctx.fillText('等待内核数据…', PADDING.left + plotWidth / 2, PADDING.top + plotHeight / 2)
    return
  }

  const step = plotWidth / (WINDOW_SECONDS - 1)
  const startIndex = Math.max(0, WINDOW_SECONDS - samples.length)
  const toPoints = (key: 'down' | 'up'): Point[] =>
    samples.map((sample, index) => ({
      x: PADDING.left + (startIndex + index) * step,
      y: baseline - (sample[key] / maxValue) * plotHeight,
    }))

  const downPoints = toPoints('down')
  const upPoints = toPoints('up')

  fillArea(
    ctx,
    downPoints,
    baseline,
    dark ? 'rgba(129, 140, 248, 0.22)' : 'rgba(79, 70, 229, 0.16)',
  )
  fillArea(ctx, upPoints, baseline, dark ? 'rgba(114, 199, 162, 0.16)' : 'rgba(71, 154, 125, 0.12)')

  ctx.lineWidth = 1.75
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  ctx.strokeStyle = colors.down
  traceLine(ctx, downPoints)

  ctx.strokeStyle = colors.up
  traceLine(ctx, upPoints)

  if (samples.length === 1) {
    const point = downPoints[0]
    if (point) {
      ctx.fillStyle = colors.down
      ctx.beginPath()
      ctx.arc(point.x, point.y, 2.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

interface TrafficChartProps {
  samples: TrafficSample[]
  className?: string
}

/** Canvas-based rolling traffic chart. Redraws on new samples, resize and theme changes. */
export function TrafficChart({ samples, className }: TrafficChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const dark = useIsDark()

  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (rect) setSize({ width: rect.width, height: rect.height })
    })
    observer.observe(element)
    setSize({ width: element.clientWidth, height: element.clientHeight })

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || size.width <= 0 || size.height <= 0) return

    const context = canvas.getContext('2d')
    if (!context) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(size.width * dpr)
    canvas.height = Math.round(size.height * dpr)
    context.setTransform(dpr, 0, 0, dpr, 0, 0)
    context.clearRect(0, 0, size.width, size.height)
    drawChart(context, size.width, size.height, samples, dark)
  }, [samples, size, dark])

  return (
    <div ref={containerRef} className={className}>
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  )
}
