import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'

import { AppProviders } from '@/app/providers'
import { router } from '@/app/router'
import { useSettingsStore } from '@/stores/settings'

import './index.css'

/**
 * `?endpoint=127.0.0.1:9090` pre-configures the controller before the first request,
 * which makes it easy to hand someone a working link (the demo and mihomo-hosted
 * deployments keep their stored settings). The parameter is stripped afterwards so
 * it doesn't linger in the address bar or get bookmarked by accident.
 */
function applyEndpointFromUrl() {
  const params = new URLSearchParams(window.location.search)
  const endpoint = params.get('endpoint')?.trim()
  if (!endpoint) return

  useSettingsStore.getState().setConnection(endpoint, params.get('secret') ?? '')
  params.delete('endpoint')
  params.delete('secret')
  const search = params.toString()
  window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`)
}

applyEndpointFromUrl()

const container = document.getElementById('root')
if (!container) throw new Error('Root element #root not found')

createRoot(container).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
)
