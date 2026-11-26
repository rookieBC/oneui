import { useEffect, useRef } from 'react'

interface SparklineProps {
  /** Oldest → newest sample values. */
  values: number[]
  className?: string
  stroke: string
  fill?: string
}

/** Tiny canvas line, used for inline metric previews. */
export function Sparkline({ values, className, stroke, fill }: SparklineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    const ratio = window.devicePixelRatio || 1
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (width === 0 || height === 0) return

    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.clearRect(0, 0, width, height)

    if (values.length < 2) return
    const peak = Math.max(...values, 1)
    const step = width / (values.length - 1)
    const y = (value: number) => height - 1 - (value / peak) * (height - 2)

    context.beginPath()
    values.forEach((value, index) => {
      const x = index * step
      if (index === 0) context.moveTo(x, y(value))
      else context.lineTo(x, y(value))
    })

    if (fill) {
      context.lineTo(width, height)
      context.lineTo(0, height)
      context.closePath()
      context.fillStyle = fill
      context.fill()
    }

    context.beginPath()
    values.forEach((value, index) => {
      const x = index * step
      if (index === 0) context.moveTo(x, y(value))
      else context.lineTo(x, y(value))
    })
    context.strokeStyle = stroke
    context.lineWidth = 1.5
    context.lineJoin = 'round'
    context.stroke()
  }, [values, stroke, fill])

  return <canvas ref={canvasRef} className={className} aria-hidden />
}
