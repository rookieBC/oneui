import { Suspense } from 'react'
import { Outlet } from 'react-router'

import { ConnectionDialog } from '@/components/connection-dialog'
import { DemoBanner } from '@/components/demo-banner'
import { MobileNav } from '@/components/layout/mobile-nav'
import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'

function RouteFallback() {
  return (
    <div className="flex min-h-0 flex-1 animate-pulse flex-col gap-4">
      <div className="grid flex-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <div className="h-full min-h-[371px] rounded-xl border border-border/60 bg-card" />
        <div className="h-full min-h-[371px] rounded-xl border border-border/60 bg-card" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-[65px] rounded-xl border border-border/60 bg-card" />
        ))}
      </div>
    </div>
  )
}

export function AppShell() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <Sidebar />

      <div className="flex min-h-0 flex-1 flex-col lg:pl-[264px]">
        <DemoBanner />
        <Topbar />
        {/* 页面高度锁定在视口内，滚动交给 main —— 列表页才能在卡片内部滚动。 */}
        <main className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col overflow-y-auto px-4 py-7 sm:px-6 lg:px-10 lg:py-10">
          <div className="flex min-h-0 flex-1 flex-col">
            <Suspense fallback={<RouteFallback />}>
              <Outlet />
            </Suspense>
          </div>
          <footer className="mt-6 shrink-0 text-xs text-muted-foreground/60">
            OneUI · 为 mihomo 打造的现代控制台
          </footer>
        </main>
      </div>

      <MobileNav />
      <ConnectionDialog />
    </div>
  )
}
