import { lazy } from 'react'
import { createBrowserRouter } from 'react-router'

import { AppShell } from './app-shell'
import { RouteErrorPage } from './error-page'
import { NotFoundPage } from './not-found-page'

const DashboardPage = lazy(() => import('@/features/dashboard/dashboard-page'))
const ProxiesPage = lazy(() => import('@/features/proxies/proxies-page'))
const ProvidersPage = lazy(() => import('@/features/providers/providers-page'))
const ConnectionsPage = lazy(() => import('@/features/connections/connections-page'))
const RulesPage = lazy(() => import('@/features/rules/rules-page'))
const LogsPage = lazy(() => import('@/features/logs/logs-page'))
const ConfigPage = lazy(() => import('@/features/config/config-page'))
const SettingsPage = lazy(() => import('@/features/settings/settings-page'))

/** 部署到子路径（如 GitHub Pages 的 /oneui/）时，路由要跟着 base 走。 */
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined

export const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <AppShell />,
      errorElement: <RouteErrorPage />,
      children: [
        { index: true, element: <DashboardPage /> },
        { path: 'proxies', element: <ProxiesPage /> },
        { path: 'providers', element: <ProvidersPage /> },
        { path: 'connections', element: <ConnectionsPage /> },
        { path: 'rules', element: <RulesPage /> },
        { path: 'logs', element: <LogsPage /> },
        { path: 'config', element: <ConfigPage /> },
        { path: 'settings', element: <SettingsPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
  { basename },
)
