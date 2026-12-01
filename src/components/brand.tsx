import { useId } from 'react'

import { cn } from '@/lib/cn'

interface BrandMarkProps {
  className?: string
}

export function BrandMark({ className }: BrandMarkProps) {
  const gradientId = useId()

  return (
    <svg
      viewBox="0 0 64 64"
      className={cn('size-9 shrink-0', className)}
      role="img"
      aria-label="OneUI"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="6"
          y1="2"
          x2="58"
          y2="62"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#818cf8" />
          <stop offset="1" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
      <path
        d="M25 27.5 33.5 21v23"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M42.5 24.5a12.5 12.5 0 0 1 0 15"
        fill="none"
        stroke="#fff"
        strokeOpacity=".55"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <BrandMark />
      <div className="flex flex-col leading-none">
        <span className="text-[17px] font-semibold tracking-tight">OneUI</span>
        <span className="mt-0.5 text-2xs tracking-wide text-muted-foreground">mihomo 控制台</span>
      </div>
    </div>
  )
}
