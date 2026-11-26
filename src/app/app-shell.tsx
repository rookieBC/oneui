import { Suspense } from 'react'
import { Outlet } from 'react-router'

import { ConnectionDialog } from '@/components/connection-dialog'
import { DemoBanner } from '@/components/demo-banner'
import { MobileNav } from '@/components/layout/mobile-nav'
import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'

function RouteFallback() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="space-y-2">
        <div className="h-6 w-40 rounded-md bg-muted" />
        <div className="h-4 w-64 rounded-md bg-muted" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 rounded-xl border border-border/60 bg-card" />
        ))}
      </div>
      <div className="h-64 rounded-xl border border-border/60 bg-card" />
    </div>
  )
}

export function AppShell() {
  return (
    <div className="min-h-svh">
      <Sidebar />

      <div className="flex min-h-svh flex-col lg:pl-[236px]">
        <DemoBanner />
        <Topbar />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="mx-auto w-full max-w-[1440px] px-4 pb-6 text-[11px] text-muted-foreground/60 sm:px-6 lg:px-8">
          OneUI · 为 mihomo 打造的现代控制台
        </footer>
      </div>

      <MobileNav />
      <ConnectionDialog />
    </div>
  )
}
