import { Suspense } from 'react'
import { Outlet } from 'react-router'

import { ConnectionDialog } from '@/components/connection-dialog'
import { DemoBanner } from '@/components/demo-banner'
import { MobileNav } from '@/components/layout/mobile-nav'
import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'

function RouteFallback() {
  return (
    <div className="flex flex-1 animate-pulse flex-col gap-4">
      <div className="grid flex-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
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
    <div className="min-h-svh">
      <Sidebar />

      <div className="flex min-h-svh flex-col lg:pl-[264px]">
        <DemoBanner />
        <Topbar />
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-7 sm:px-6 lg:px-10 lg:py-10">
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="mx-auto w-full max-w-[1440px] px-4 pb-8 text-xs text-muted-foreground/60 sm:px-6 lg:px-8">
          OneUI · 为 mihomo 打造的现代控制台
        </footer>
      </div>

      <MobileNav />
      <ConnectionDialog />
    </div>
  )
}
